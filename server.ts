import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const ACCESS_TOKEN_TTL_SEC = 30 * 60;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface ServerUser {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: string;
  passwordHash: string;
}

interface RefreshRecord {
  userId: string;
  expiresAtMs: number;
  revoked: boolean;
}

interface JwtClaims {
  sub: string;
  email: string;
  name: string;
  role: string;
  tenant_id: string;
  iat: number;
  exp: number;
}

const usersByEmail = new Map<string, ServerUser>();
const usersById = new Map<string, ServerUser>();
const refreshTokensByHash = new Map<string, RefreshRecord>();

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signJwt(user: ServerUser): { token: string; expiresAtUtc: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + ACCESS_TOKEN_TTL_SEC;
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
      tenant_id: user.tenantId,
      iat: nowSec,
      exp: expSec,
    } satisfies JwtClaims)
  );
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest()
  );
  return {
    token: `${header}.${payload}.${sig}`,
    expiresAtUtc: new Date(expSec * 1000).toISOString(),
  };
}

function verifyJwt(token: string): JwtClaims | null {
  const segments = token.split('.');
  if (segments.length !== 3) return null;
  const [header, payload, signature] = segments;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest()
  );
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const claims = JSON.parse(base64UrlDecode(payload)) as JwtClaims;
    if (!claims.exp || claims.exp * 1000 <= Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}

function issueAuthEnvelope(user: ServerUser) {
  const { token, expiresAtUtc } = signJwt(user);
  const rawRefresh = crypto.randomBytes(40).toString('base64url');
  const refreshHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');
  refreshTokensByHash.set(refreshHash, {
    userId: user.id,
    expiresAtMs: Date.now() + REFRESH_TOKEN_TTL_MS,
    revoked: false,
  });

  return {
    accessToken: token,
    refreshToken: rawRefresh,
    expiresAtUtc,
    tokenType: 'Bearer',
    user: {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  };
}

interface AuthedRequest extends Request {
  authClaims?: JwtClaims;
}

function requireJwtAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const claims = verifyJwt(token);
  if (!claims) {
    res.status(401).json({ error: 'JWT token is invalid or expired.' });
    return;
  }
  req.authClaims = claims;
  next();
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface VaultChunkInput {
  fileName: string;
  pageNumber: number;
  paragraphNumber: number;
  category: string;
  excerpt: string;
}

interface WorkspaceFileNode {
  path: string;
  group: 'Service' | 'UI' | 'Mobile';
  language: string;
  content: string;
}

function collectWorkspaceFiles(): WorkspaceFileNode[] {
  const roots: Array<'Service' | 'UI' | 'Mobile'> = ['Service', 'UI', 'Mobile'];
  const collected: WorkspaceFileNode[] = [];
  const cwd = process.cwd();

  const walk = (dirPath: string, group: 'Service' | 'UI' | 'Mobile') => {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.name === 'node_modules' ||
        entry.name === 'bin' ||
        entry.name === 'obj' ||
        entry.name === 'dist'
      ) {
        continue;
      }
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, group);
      } else {
        const relPath = path.relative(cwd, fullPath).replace(/\\/g, '/');
        const ext = path.extname(entry.name).toLowerCase();
        const langMap: Record<string, string> = {
          '.cs': 'csharp',
          '.csproj': 'xml',
          '.sln': 'text',
          '.yaml': 'yaml',
          '.yml': 'yaml',
          '.md': 'markdown',
          '.ts': 'typescript',
          '.tsx': 'tsx',
          '.json': 'json',
          '.html': 'html',
          '.sh': 'bash',
        };
        const content = fs.readFileSync(fullPath, 'utf-8');
        collected.push({
          path: relPath,
          group,
          language: entry.name === 'Dockerfile' ? 'dockerfile' : (langMap[ext] ?? 'text'),
          content,
        });
      }
    }
  };

  for (const group of roots) {
    walk(path.join(cwd, group), group);
  }

  return collected.sort((a, b) => a.path.localeCompare(b.path));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'TenderForge RFP Engine' });
  });

  // Auth routes
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    res.json({ hasUsers: usersById.size > 0 });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, fullName, password, role } = req.body as {
      email?: string;
      fullName?: string;
      password?: string;
      role?: string;
    };

    if (!email?.trim() || !fullName?.trim() || !password || password.length < 8) {
      res.status(400).json({
        error: 'Valid email, fullName, and password (at least 8 characters) are required.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (usersByEmail.has(normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user: ServerUser = {
      id: crypto.randomUUID(),
      tenantId: '11111111-1111-1111-1111-111111111111',
      email: normalizedEmail,
      fullName: fullName.trim(),
      role: role || (usersById.size === 0 ? 'Proposal Manager' : 'Subject Matter Expert (SME)'),
      passwordHash: hashPasswordScrypt(password),
    };

    usersByEmail.set(normalizedEmail, user);
    usersById.set(user.id, user);
    res.status(201).json(issueAuthEnvelope(user));
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = usersByEmail.get(email.trim().toLowerCase());
    if (!user || !verifyPasswordScrypt(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    res.json(issueAuthEnvelope(user));
  });

  app.post('/api/auth/refresh', (req, res) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (!refreshToken) {
      res.status(400).json({ error: 'refreshToken is required.' });
      return;
    }
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const record = refreshTokensByHash.get(hash);
    if (!record || record.revoked || record.expiresAtMs <= Date.now()) {
      res.status(401).json({ error: 'Refresh token is invalid or expired.' });
      return;
    }
    const user = usersById.get(record.userId);
    if (!user) {
      res.status(401).json({ error: 'User account not found.' });
      return;
    }
    record.revoked = true;
    res.json(issueAuthEnvelope(user));
  });

  app.get('/api/auth/me', requireJwtAuth, (req: AuthedRequest, res) => {
    const claims = req.authClaims!;
    res.json({
      id: claims.sub,
      tenantId: claims.tenant_id,
      email: claims.email,
      fullName: claims.name,
      role: claims.role,
    });
  });

  app.post('/api/auth/logout', requireJwtAuth, (req: AuthedRequest, res) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (refreshToken) {
      const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      const record = refreshTokensByHash.get(hash);
      if (record && record.userId === req.authClaims?.sub) {
        record.revoked = true;
      }
    }
    res.status(204).end();
  });

  // Protected API routes requiring valid JWT Bearer token
  app.get('/api/workspace/files', requireJwtAuth, (_req, res) => {
    try {
      const files = collectWorkspaceFiles();
      res.json({ files });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to inspect workspace files.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/rag/draft', requireJwtAuth, async (req, res) => {
    try {
      const { requirementText, referenceCode, tone, approvedChunks } = req.body as {
        requirementText: string;
        referenceCode: string;
        tone: string;
        approvedChunks: VaultChunkInput[];
      };

      if (!requirementText || !Array.isArray(approvedChunks)) {
        res.status(400).json({ error: 'requirementText and approvedChunks are required.' });
        return;
      }

      const ai = getAiClient();

      const toneInstructions: Record<string, string> = {
        'Executive Summary':
          'Write a concise, strategic 2-3 sentence executive value proposition.',
        'Detailed Technical':
          'Write an exhaustive technical operational response referencing exact standards, architectures, and controls.',
        'Structured Matrix Cell':
          'Write compact bullet points (under 240 characters total) engineered to fit inside an Excel compliance matrix cell.',
      };

      const contextBlock =
        approvedChunks.length === 0
          ? 'NO APPROVED DOCUMENTS AVAILABLE.'
          : approvedChunks
              .map(
                (c, i) =>
                  `[Fragment ${i + 1}] File: ${c.fileName} | Page: ${c.pageNumber} | Paragraph: ${c.paragraphNumber} | Category: ${c.category}\nContent: ${c.excerpt}`
              )
              .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `RFP Requirement (${referenceCode}): ${requirementText}

Tone Preset: ${tone} (${toneInstructions[tone] ?? toneInstructions['Detailed Technical']})

Approved Enterprise Knowledge Vault Fragments:
${contextBlock}`,
        config: {
          systemInstruction:
            'You are a zero-hallucination enterprise RFP response drafting engine. Use ONLY facts explicitly present in the Approved Enterprise Knowledge Vault Fragments. Do NOT invent certifications, fleet counts, SLAs, or policies. Score relevance from 0.0 to 1.0. If the fragments do not substantively satisfy the requirement (relevance < 0.70), set abstained=true and set draftedText exactly to "[MISSING EVIDENCE GAP FLAGGED]". Otherwise set abstained=false and include inline citations on every sentence in the exact format [Source: <File>, Page <PageNumber>].',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              abstained: { type: Type.BOOLEAN },
              confidenceScore: { type: Type.NUMBER },
              draftedText: { type: Type.STRING },
              citations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fileName: { type: Type.STRING },
                    pageNumber: { type: Type.INTEGER },
                    paragraphNumber: { type: Type.INTEGER },
                    relevanceScore: { type: Type.NUMBER },
                  },
                  required: ['fileName', 'pageNumber', 'paragraphNumber', 'relevanceScore'],
                },
              },
            },
            required: ['abstained', 'confidenceScore', 'draftedText', 'citations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed.confidenceScore < 0.7) {
        parsed.abstained = true;
        parsed.draftedText = '[MISSING EVIDENCE GAP FLAGGED]';
      }
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'RAG drafting failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/rfp/parse', requireJwtAuth, async (req, res) => {
    try {
      const { rawTenderText, approvedDocs } = req.body as {
        rawTenderText: string;
        approvedDocs: Array<{ fileName: string; category: string; excerpt: string }>;
      };

      if (!rawTenderText?.trim()) {
        res.status(400).json({ error: 'rawTenderText is required.' });
        return;
      }

      const ai = getAiClient();
      const vaultSummary = approvedDocs
        .map((d) => `- ${d.fileName} (${d.category}): ${d.excerpt}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Parse this tender excerpt into structured Compliance Matrix requirements and match against the Approved Knowledge Vault.

Tender Text:
${rawTenderText}

Approved Knowledge Vault Summary:
${vaultSummary}`,
        config: {
          systemInstruction:
            'Extract each distinct tender requirement into a structured Compliance Matrix row. Classify section as one of: "Technical Specifications", "Mandatory Qualifications", "Commercial Terms", "SLA Requirements". Classify status as one of: "Compliant", "Partially Compliant", "Non-Compliant", "Needs Verification". Set matchScore 0-100 based strictly on the provided Approved Vault Summary.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                referenceCode: { type: Type.STRING },
                section: { type: Type.STRING },
                requirementText: { type: Type.STRING },
                status: { type: Type.STRING },
                matchScore: { type: Type.INTEGER },
                matchedSource: { type: Type.STRING },
              },
              required: ['referenceCode', 'section', 'requirementText', 'status', 'matchScore'],
            },
          },
        },
      });

      const items = JSON.parse((response.text ?? '[]').trim());
      res.json({ items });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'RFP parsing failed.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TenderForge server listening on http://localhost:${PORT}`);
  });
}

startServer();
