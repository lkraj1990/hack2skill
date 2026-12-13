import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const ACCESS_TOKEN_TTL_SEC = 30 * 60;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_TENANT_ID = '11111111-1111-1111-1111-111111111111';

const sqlDbPath = process.env.SQLITE_DB_PATH || '/tmp/tenderforge.db';
const db = new DatabaseSync(sqlDbPath);

function initSqlDatabase() {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS UserAccounts (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      create_date TEXT NOT NULL,
      created_by TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS RefreshTokens (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at_ms INTEGER NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS TenantOrganizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tier TEXT NOT NULL,
      seats_used INTEGER NOT NULL,
      seats_limit INTEGER NOT NULL,
      monthly_rfps_parsed INTEGER NOT NULL,
      monthly_rfp_limit INTEGER NOT NULL,
      storage_used_gb INTEGER NOT NULL,
      storage_limit_gb INTEGER NOT NULL,
      sso_provider TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS VaultDocuments (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      category TEXT NOT NULL,
      lifecycle_state TEXT NOT NULL,
      target_sectors_json TEXT NOT NULL,
      client_size_tier TEXT NOT NULL,
      deal_value_range TEXT NOT NULL,
      domain_tags_json TEXT NOT NULL,
      expires_at TEXT,
      days_until_expiry INTEGER,
      page_number INTEGER NOT NULL,
      paragraph_number INTEGER NOT NULL,
      excerpt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ComplianceRequirements (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      reference_code TEXT NOT NULL,
      section TEXT NOT NULL,
      requirement_text TEXT NOT NULL,
      status TEXT NOT NULL,
      match_score INTEGER NOT NULL,
      matched_source TEXT NOT NULL,
      flagged_for_addendum_re_review INTEGER NOT NULL DEFAULT 0,
      assigned_sme TEXT NOT NULL,
      due_date TEXT NOT NULL,
      escalation_triggered INTEGER NOT NULL DEFAULT 0,
      tone TEXT NOT NULL,
      drafted_response TEXT NOT NULL,
      confidence_score REAL NOT NULL,
      abstained INTEGER NOT NULL DEFAULT 0,
      citations_json TEXT NOT NULL,
      approval_stage TEXT NOT NULL,
      audit_trail_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS AddendumDiffs (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      addendum_title TEXT NOT NULL,
      reference_code TEXT NOT NULL,
      change_type TEXT NOT NULL,
      previous_text TEXT NOT NULL,
      updated_text TEXT NOT NULL,
      applied INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ComplianceGaps (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      mandatory_requirement TEXT NOT NULL,
      identified_vault_match TEXT NOT NULL,
      expiry_or_status TEXT NOT NULL,
      action_required TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0
    );
  `);

  const tenantRow = db
    .prepare('SELECT COUNT(*) as cnt FROM TenantOrganizations')
    .get() as { cnt: number };

  if (tenantRow.cnt === 0) {
    db.prepare(
      `INSERT INTO TenantOrganizations (id, name, tier, seats_used, seats_limit, monthly_rfps_parsed, monthly_rfp_limit, storage_used_gb, storage_limit_gb, sso_provider)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      DEFAULT_TENANT_ID,
      'Apex Global Systems',
      'Enterprise',
      18,
      100,
      14,
      999,
      142,
      1024,
      'Okta SAML 2.0 + Azure AD'
    );

    const insertVault = db.prepare(
      `INSERT INTO VaultDocuments (id, tenant_id, file_name, category, lifecycle_state, target_sectors_json, client_size_tier, deal_value_range, domain_tags_json, expires_at, days_until_expiry, page_number, paragraph_number, excerpt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const seedDocs = [
      [
        'v-1',
        DEFAULT_TENANT_ID,
        'ISO_27001_Cert_2024.pdf',
        'Certificate',
        'Approved',
        JSON.stringify(['IT Services', 'Financial Services']),
        'Enterprise',
        '$1M - $25M',
        JSON.stringify(['ISO 27001', 'Information Security', 'Audit']),
        '2026-12-28',
        18,
        2,
        1,
        'Apex Global Systems maintains an active ISO/IEC 27001:2022 Information Security Management System certified across all cloud production clusters and operational centers.',
      ],
      [
        'v-2',
        DEFAULT_TENANT_ID,
        'Security_Overview_2024.pdf',
        'Proposal',
        'Approved',
        JSON.stringify(['IT Services', 'Public Sector', 'Financial Services']),
        'Government / Public Tender',
        '$5M - $50M',
        JSON.stringify(['AES-256', 'TLS 1.3', 'Zero Trust']),
        null,
        null,
        12,
        3,
        'The platform enforces AES-256 bit encryption for all data at rest across relational database clusters and encrypted object storage buckets.',
      ],
      [
        'v-3',
        DEFAULT_TENANT_ID,
        'Infrastructure_Policy.docx',
        'Legal SLA',
        'Approved',
        JSON.stringify(['IT Services', 'Logistics']),
        'Enterprise',
        '$1M - $25M',
        JSON.stringify(['TLS 1.3', 'High Availability', '99.95% SLA']),
        null,
        null,
        4,
        2,
        'All data in transit is encrypted using TLS 1.3 protocol standards with automated certificate rotation. Enterprise tier deployments carry a 99.95% monthly uptime SLA backed by 24/7 L3 escalation.',
      ],
      [
        'v-4',
        DEFAULT_TENANT_ID,
        'Logistics_Fleet_v2.docx',
        'Case Study',
        'Approved',
        JSON.stringify(['Logistics']),
        'Mid-Market',
        '$500K - $5M',
        JSON.stringify(['Cold Chain', 'Telemetry', 'Fleet Operations']),
        null,
        null,
        7,
        4,
        'Current regional cold-chain deployment operates 320 GPS-monitored refrigerated transport units with continuous thermal telemetry.',
      ],
      [
        'v-5',
        DEFAULT_TENANT_ID,
        'SOC2_TypeII_2025.pdf',
        'Certificate',
        'Approved',
        JSON.stringify(['IT Services', 'Financial Services']),
        'Enterprise',
        '$1M - $50M',
        JSON.stringify(['SOC 2 Type II', 'Compliance']),
        '2027-01-29',
        50,
        1,
        2,
        'Unqualified SOC 2 Type II attestation report covering Security, Availability, and Confidentiality trust service criteria.',
      ],
      [
        'v-6',
        DEFAULT_TENANT_ID,
        'Tax_Clearance_22.pdf',
        'Financial',
        'Deprecated',
        JSON.stringify(['Public Sector']),
        'Government / Public Tender',
        '$1M - $10M',
        JSON.stringify(['Tax Clearance', 'Statutory']),
        '2026-12-15',
        5,
        1,
        1,
        'Historical FY 2022-23 tax clearance certificate pending FY 2025-26 upload.',
      ],
      [
        'v-7',
        DEFAULT_TENANT_ID,
        'CV_John_Doe_2022.docx',
        'CV',
        'Draft',
        JSON.stringify(['IT Services']),
        'Enterprise',
        '$1M - $15M',
        JSON.stringify(['Lead Architect', 'Cloud Migration']),
        null,
        null,
        1,
        1,
        'Unverified draft resume update for Lead Cloud Architect.',
      ],
    ];

    for (const row of seedDocs) {
      insertVault.run(...row);
    }

    const insertReq = db.prepare(
      `INSERT INTO ComplianceRequirements (id, tenant_id, reference_code, section, requirement_text, status, match_score, matched_source, flagged_for_addendum_re_review, assigned_sme, due_date, escalation_triggered, tone, drafted_response, confidence_score, abstained, citations_json, approval_stage, audit_trail_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const seedReqs = [
      [
        'req-1',
        DEFAULT_TENANT_ID,
        '3.1',
        'Mandatory Qualifications',
        'Vendor must hold an active ISO 27001 certification across all data processing facilities.',
        'Compliant',
        98,
        'ISO_27001_Cert_2024.pdf',
        0,
        'Priya Nair',
        '2026-12-17',
        0,
        'Detailed Technical',
        'Apex Global Systems maintains an active ISO/IEC 27001:2022 Information Security Management System certified across all cloud production clusters and operational centers [Source: ISO_27001_Cert_2024.pdf, Page 2].',
        0.98,
        0,
        JSON.stringify([{ fileName: 'ISO_27001_Cert_2024.pdf', pageNumber: 2, paragraphNumber: 1, relevanceScore: 0.98 }]),
        'Compliance / Legal Sign-off',
        JSON.stringify([
          { id: 'aud-1', actor: 'RAG Engine', role: 'System Draft', message: 'Generated grounded response using ISO_27001_Cert_2024.pdf (Confidence: 98%).', version: '1.0', timestampUtc: '2026-12-09 09:15 UTC' },
          { id: 'aud-2', actor: 'Priya Nair', role: 'Subject Matter Expert (SME)', message: 'Verified ISO certificate scope covers EU and US production clusters.', version: '1.1', timestampUtc: '2026-12-09 14:20 UTC' },
        ]),
      ],
      [
        'req-2',
        DEFAULT_TENANT_ID,
        '3.2',
        'Technical Specifications',
        'Minimum 500 cold storage trucks equipped with live thermal telemetry and automated compliance logs.',
        'Needs Verification',
        42,
        'Logistics_Fleet_v2.docx',
        0,
        'David Chen',
        '2026-12-14',
        1,
        'Detailed Technical',
        '[MISSING EVIDENCE GAP FLAGGED]',
        0.42,
        1,
        JSON.stringify([]),
        'SME Draft Completion',
        JSON.stringify([
          { id: 'aud-3', actor: 'RAG Engine', role: 'System Guardrail', message: 'Abstained from drafting (relevance 42% < 70% threshold). Vault shows 320 units vs 500 required.', version: '1.0', timestampUtc: '2026-12-09 10:02 UTC' },
        ]),
      ],
      [
        'req-3',
        DEFAULT_TENANT_ID,
        '4.1',
        'Technical Specifications',
        'Describe your data encryption standards at rest and in transit.',
        'Compliant',
        96,
        'Security_Overview_2024.pdf',
        0,
        'Jane Doe',
        '2026-12-18',
        0,
        'Detailed Technical',
        'The platform enforces AES-256 bit encryption for all data at rest across relational database clusters and encrypted object storage buckets [Source: Security_Overview_2024.pdf, Page 12]. All data in transit is encrypted using TLS 1.3 protocol standards with automated certificate rotation [Source: Infrastructure_Policy.docx, Page 4].',
        0.96,
        0,
        JSON.stringify([
          { fileName: 'Security_Overview_2024.pdf', pageNumber: 12, paragraphNumber: 3, relevanceScore: 0.96 },
          { fileName: 'Infrastructure_Policy.docx', pageNumber: 4, paragraphNumber: 2, relevanceScore: 0.93 },
        ]),
        'Executive Approval Gate',
        JSON.stringify([
          { id: 'aud-4', actor: 'RAG Engine', role: 'System Draft', message: 'Synthesized multi-source response from Security_Overview_2024.pdf & Infrastructure_Policy.docx.', version: '1.0', timestampUtc: '2026-12-08 16:40 UTC' },
          { id: 'aud-5', actor: 'Elena Rostova', role: 'Compliance / Legal Reviewer', message: 'Validated AES-256 & TLS 1.3 representations against Infosec policy.', version: '1.1', timestampUtc: '2026-12-09 11:05 UTC' },
        ]),
      ],
      [
        'req-4',
        DEFAULT_TENANT_ID,
        '4.2',
        'SLA Requirements',
        'Provide 24/7 on-site L3 engineer support and commit to a 99.95% monthly platform availability SLA.',
        'Partially Compliant',
        78,
        'Infrastructure_Policy.docx',
        1,
        'Jane Doe',
        '2026-12-15',
        1,
        'Detailed Technical',
        'Enterprise tier deployments carry a 99.95% monthly uptime SLA backed by 24/7 L3 remote engineering escalation [Source: Infrastructure_Policy.docx, Page 4].',
        0.84,
        0,
        JSON.stringify([
          { fileName: 'Infrastructure_Policy.docx', pageNumber: 4, paragraphNumber: 2, relevanceScore: 0.84 },
        ]),
        'SME Draft Completion',
        JSON.stringify([
          { id: 'aud-6', actor: 'RAG Engine', role: 'System Draft', message: 'Engine generated response using Infrastructure_Policy.docx (Confidence: 84%).', version: '1.0', timestampUtc: '2026-12-09 14:32 UTC' },
          { id: 'aud-7', actor: 'Jane Doe', role: 'Subject Matter Expert (SME)', message: 'Updated SLA target from 99.9% to 99.95% to align with enterprise tier.', version: '1.2', timestampUtc: '2026-12-10 08:15 UTC' },
        ]),
      ],
    ];

    for (const req of seedReqs) {
      insertReq.run(...req);
    }

    const insertDiff = db.prepare(
      `INSERT INTO AddendumDiffs (id, tenant_id, addendum_title, reference_code, change_type, previous_text, updated_text, applied)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertDiff.run(
      'diff-1',
      DEFAULT_TENANT_ID,
      'Corrigendum #2 — Issued 2026-12-10',
      '4.2',
      'Edited',
      'Provide remote L3 engineer support during business hours and commit to 99.9% monthly uptime SLA.',
      'Provide 24/7 on-site L3 engineer support and commit to a 99.95% monthly platform availability SLA.',
      1
    );
    insertDiff.run(
      'diff-2',
      DEFAULT_TENANT_ID,
      'Corrigendum #2 — Issued 2026-12-10',
      '5.4',
      'Inserted',
      'No prior clause in base tender package.',
      'All subcontractors processing buyer PII must hold valid SOC 2 Type II attestation prior to contract award.',
      0
    );

    const insertGap = db.prepare(
      `INSERT INTO ComplianceGaps (id, tenant_id, mandatory_requirement, identified_vault_match, expiry_or_status, action_required, resolved)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    insertGap.run('gap-1', DEFAULT_TENANT_ID, 'Tax Clearance Certificate (FY 25-26)', 'Tax_Clearance_22.pdf', 'Deprecated / Expiring in 5d', 'Upload current FY tax clearance certificate', 0);
    insertGap.run('gap-2', DEFAULT_TENANT_ID, 'ISO 9001 Quality Management Certificate', 'None', 'Missing', 'Request signed certificate from Quality SME', 0);
    insertGap.run('gap-3', DEFAULT_TENANT_ID, 'Lead Cloud Architect Resume (Updated 2026)', 'CV_John_Doe_2022.docx', 'Draft (Excluded from RAG)', 'Approve updated resume in Knowledge Vault', 0);
    insertGap.run('gap-4', DEFAULT_TENANT_ID, '500 Cold Storage Fleet Capacity Proof (Ref 3.2)', 'Logistics_Fleet_v2.docx (320 units)', 'Insufficient Coverage (42%)', 'Confirm partner fleet addendum with Operations', 0);
  }
}

initSqlDatabase();

interface ServerUser {
  id: string;
  tenant_id: string;
  email: string;
  full_name: string;
  role: string;
  password_hash: string;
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
      name: user.full_name,
      role: user.role,
      tenant_id: user.tenant_id,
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
  db.prepare(
    'INSERT INTO RefreshTokens (token_hash, user_id, expires_at_ms, revoked) VALUES (?, ?, ?, 0)'
  ).run(refreshHash, user.id, Date.now() + REFRESH_TOKEN_TTL_MS);

  return {
    accessToken: token,
    refreshToken: rawRefresh,
    expiresAtUtc,
    tokenType: 'Bearer',
    user: {
      id: user.id,
      tenantId: user.tenant_id,
      email: user.email,
      fullName: user.full_name,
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

function mapVaultRow(r: Record<string, unknown>) {
  return {
    id: r.id,
    fileName: r.file_name,
    category: r.category,
    lifecycleState: r.lifecycle_state,
    targetSectors: JSON.parse(String(r.target_sectors_json)),
    clientSizeTier: r.client_size_tier,
    dealValueRange: r.deal_value_range,
    domainTags: JSON.parse(String(r.domain_tags_json)),
    expiresAt: r.expires_at ?? undefined,
    daysUntilExpiry: r.days_until_expiry ?? undefined,
    pageNumber: r.page_number,
    paragraphNumber: r.paragraph_number,
    excerpt: r.excerpt,
  };
}

function mapRequirementRow(r: Record<string, unknown>) {
  return {
    id: r.id,
    referenceCode: r.reference_code,
    section: r.section,
    requirementText: r.requirement_text,
    status: r.status,
    matchScore: r.match_score,
    matchedSource: r.matched_source,
    flaggedForAddendumReReview: Boolean(r.flagged_for_addendum_re_review),
    assignedSme: r.assigned_sme,
    dueDate: r.due_date,
    escalationTriggered: Boolean(r.escalation_triggered),
    tone: r.tone,
    draftedResponse: r.drafted_response,
    confidenceScore: r.confidence_score,
    abstained: Boolean(r.abstained),
    citations: JSON.parse(String(r.citations_json)),
    approvalStage: r.approval_stage,
    auditTrail: JSON.parse(String(r.audit_trail_json)),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'TenderForge RFP Engine', database: 'SQLite SQL' });
  });

  // Auth routes backed by SQL UserAccounts & RefreshTokens tables
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const row = db.prepare('SELECT COUNT(*) as cnt FROM UserAccounts').get() as { cnt: number };
    res.json({ hasUsers: row.cnt > 0 });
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
    const existing = db
      .prepare('SELECT id FROM UserAccounts WHERE email = ?')
      .get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM UserAccounts').get() as { cnt: number };
    const id = crypto.randomUUID();
    const assignedRole =
      role || (countRow.cnt === 0 ? 'Proposal Manager' : 'Subject Matter Expert (SME)');
    const passwordHash = hashPasswordScrypt(password);

    db.prepare(
      `INSERT INTO UserAccounts (id, tenant_id, email, full_name, role, password_hash, create_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      DEFAULT_TENANT_ID,
      normalizedEmail,
      fullName.trim(),
      assignedRole,
      passwordHash,
      new Date().toISOString(),
      id
    );

    res.status(201).json(
      issueAuthEnvelope({
        id,
        tenant_id: DEFAULT_TENANT_ID,
        email: normalizedEmail,
        full_name: fullName.trim(),
        role: assignedRole,
        password_hash: passwordHash,
      })
    );
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = db
      .prepare('SELECT * FROM UserAccounts WHERE email = ?')
      .get(email.trim().toLowerCase()) as ServerUser | undefined;

    if (!user || !verifyPasswordScrypt(password, user.password_hash)) {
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
    const record = db
      .prepare('SELECT * FROM RefreshTokens WHERE token_hash = ?')
      .get(hash) as { user_id: string; expires_at_ms: number; revoked: number } | undefined;

    if (!record || record.revoked === 1 || record.expires_at_ms <= Date.now()) {
      res.status(401).json({ error: 'Refresh token is invalid or expired.' });
      return;
    }
    const user = db
      .prepare('SELECT * FROM UserAccounts WHERE id = ?')
      .get(record.user_id) as ServerUser | undefined;

    if (!user) {
      res.status(401).json({ error: 'User account not found.' });
      return;
    }
    db.prepare('UPDATE RefreshTokens SET revoked = 1 WHERE token_hash = ?').run(hash);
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
      db.prepare('UPDATE RefreshTokens SET revoked = 1 WHERE token_hash = ? AND user_id = ?').run(
        hash,
        req.authClaims!.sub
      );
    }
    res.status(204).end();
  });

  // Protected SQL Workspace Bootstrap & Mutation Routes
  app.get('/api/workspace/bootstrap', requireJwtAuth, (req: AuthedRequest, res) => {
    const tenantId = req.authClaims!.tenant_id;
    const tenantRow = db
      .prepare('SELECT * FROM TenantOrganizations WHERE id = ?')
      .get(tenantId) as Record<string, unknown> | undefined;

    const vaultRows = db
      .prepare('SELECT * FROM VaultDocuments WHERE tenant_id = ? ORDER BY rowid DESC')
      .all(tenantId) as Array<Record<string, unknown>>;

    const reqRows = db
      .prepare('SELECT * FROM ComplianceRequirements WHERE tenant_id = ? ORDER BY reference_code ASC')
      .all(tenantId) as Array<Record<string, unknown>>;

    const diffRows = db
      .prepare('SELECT * FROM AddendumDiffs WHERE tenant_id = ?')
      .all(tenantId) as Array<Record<string, unknown>>;

    const gapRows = db
      .prepare('SELECT * FROM ComplianceGaps WHERE tenant_id = ?')
      .all(tenantId) as Array<Record<string, unknown>>;

    res.json({
      tenant: tenantRow
        ? {
            id: tenantRow.id,
            name: tenantRow.name,
            tier: tenantRow.tier,
            seatsUsed: tenantRow.seats_used,
            seatsLimit: tenantRow.seats_limit,
            monthlyRfpsParsed: tenantRow.monthly_rfps_parsed,
            monthlyRfpLimit: tenantRow.monthly_rfp_limit,
            storageUsedGb: tenantRow.storage_used_gb,
            storageLimitGb: tenantRow.storage_limit_gb,
            ssoProvider: tenantRow.sso_provider,
          }
        : null,
      vaultDocuments: vaultRows.map(mapVaultRow),
      requirements: reqRows.map(mapRequirementRow),
      addendumDiffs: diffRows.map((d) => ({
        id: d.id,
        addendumTitle: d.addendum_title,
        referenceCode: d.reference_code,
        changeType: d.change_type,
        previousText: d.previous_text,
        updatedText: d.updated_text,
        applied: Boolean(d.applied),
      })),
      gaps: gapRows.map((g) => ({
        id: g.id,
        mandatoryRequirement: g.mandatory_requirement,
        identifiedVaultMatch: g.identified_vault_match,
        expiryOrStatus: g.expiry_or_status,
        actionRequired: g.action_required,
        resolved: Boolean(g.resolved),
      })),
    });
  });

  app.post('/api/vault/documents', requireJwtAuth, (req: AuthedRequest, res) => {
    const tenantId = req.authClaims!.tenant_id;
    const doc = req.body;
    const id = doc.id || `v-${Date.now()}`;
    db.prepare(
      `INSERT INTO VaultDocuments (id, tenant_id, file_name, category, lifecycle_state, target_sectors_json, client_size_tier, deal_value_range, domain_tags_json, expires_at, days_until_expiry, page_number, paragraph_number, excerpt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      tenantId,
      doc.fileName,
      doc.category,
      doc.lifecycleState ?? 'Approved',
      JSON.stringify(doc.targetSectors ?? []),
      doc.clientSizeTier ?? 'Enterprise',
      doc.dealValueRange ?? '$1M - $25M',
      JSON.stringify(doc.domainTags ?? []),
      doc.expiresAt ?? null,
      doc.daysUntilExpiry ?? null,
      doc.pageNumber ?? 1,
      doc.paragraphNumber ?? 1,
      doc.excerpt ?? ''
    );
    res.status(201).json({ ...doc, id });
  });

  app.patch('/api/vault/documents/:id/lifecycle', requireJwtAuth, (req: AuthedRequest, res) => {
    const { lifecycleState } = req.body as { lifecycleState: string };
    db.prepare('UPDATE VaultDocuments SET lifecycle_state = ? WHERE id = ? AND tenant_id = ?').run(
      lifecycleState,
      req.params.id,
      req.authClaims!.tenant_id
    );
    res.json({ id: req.params.id, lifecycleState });
  });

  app.patch('/api/gaps/:id/toggle', requireJwtAuth, (req: AuthedRequest, res) => {
    const row = db
      .prepare('SELECT resolved FROM ComplianceGaps WHERE id = ? AND tenant_id = ?')
      .get(req.params.id, req.authClaims!.tenant_id) as { resolved: number } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Gap not found.' });
      return;
    }
    const next = row.resolved === 1 ? 0 : 1;
    db.prepare('UPDATE ComplianceGaps SET resolved = ? WHERE id = ? AND tenant_id = ?').run(
      next,
      req.params.id,
      req.authClaims!.tenant_id
    );
    res.json({ id: req.params.id, resolved: Boolean(next) });
  });

  app.patch('/api/workflow/requirements/:id', requireJwtAuth, (req: AuthedRequest, res) => {
    const tenantId = req.authClaims!.tenant_id;
    const {
      draftedResponse,
      tone,
      assignedSme,
      dueDate,
      approvalStage,
      flaggedForAddendumReReview,
      auditTrail,
    } = req.body;

    const existing = db
      .prepare('SELECT * FROM ComplianceRequirements WHERE id = ? AND tenant_id = ?')
      .get(req.params.id, tenantId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Requirement not found.' });
      return;
    }

    db.prepare(
      `UPDATE ComplianceRequirements
       SET drafted_response = ?, tone = ?, assigned_sme = ?, due_date = ?, approval_stage = ?, flagged_for_addendum_re_review = ?, audit_trail_json = ?
       WHERE id = ? AND tenant_id = ?`
    ).run(
      String(draftedResponse ?? existing.drafted_response),
      String(tone ?? existing.tone),
      String(assignedSme ?? existing.assigned_sme),
      String(dueDate ?? existing.due_date),
      String(approvalStage ?? existing.approval_stage),
      flaggedForAddendumReReview !== undefined
        ? flaggedForAddendumReReview
          ? 1
          : 0
        : Number(existing.flagged_for_addendum_re_review),
      auditTrail ? JSON.stringify(auditTrail) : String(existing.audit_trail_json),
      req.params.id,
      tenantId
    );

    res.json({ ok: true });
  });

  app.patch('/api/admin/tier', requireJwtAuth, (req: AuthedRequest, res) => {
    const { tier, seatsLimit, monthlyRfpLimit, storageLimitGb } = req.body;
    db.prepare(
      `UPDATE TenantOrganizations SET tier = ?, seats_limit = ?, monthly_rfp_limit = ?, storage_limit_gb = ? WHERE id = ?`
    ).run(tier, seatsLimit, monthlyRfpLimit, storageLimitGb, req.authClaims!.tenant_id);
    res.json({ ok: true });
  });

  app.patch('/api/addendum/:id/apply', requireJwtAuth, (req: AuthedRequest, res) => {
    const tenantId = req.authClaims!.tenant_id;
    const diff = db
      .prepare('SELECT * FROM AddendumDiffs WHERE id = ? AND tenant_id = ?')
      .get(req.params.id, tenantId) as Record<string, unknown> | undefined;

    if (!diff) {
      res.status(404).json({ error: 'Addendum diff not found.' });
      return;
    }

    if (Number(diff.applied) === 1) {
      res.json({ id: diff.id, applied: true });
      return;
    }

    db.prepare('UPDATE AddendumDiffs SET applied = 1 WHERE id = ? AND tenant_id = ?').run(
      req.params.id,
      tenantId
    );

    const existing = db
      .prepare('SELECT id FROM ComplianceRequirements WHERE reference_code = ? AND tenant_id = ?')
      .get(String(diff.reference_code), tenantId) as { id: string } | undefined;

    if (existing) {
      db.prepare(
        `UPDATE ComplianceRequirements
         SET requirement_text = ?, flagged_for_addendum_re_review = 1, status = 'Needs Verification'
         WHERE id = ? AND tenant_id = ?`
      ).run(String(diff.updated_text), existing.id, tenantId);
      res.json({ id: diff.id, applied: true, requirementId: existing.id });
      return;
    }

    const newReqId = `req-${crypto.randomUUID().slice(0, 8)}`;
    const newCitations = [
      { fileName: 'SOC2_TypeII_2025.pdf', pageNumber: 1, paragraphNumber: 2, relevanceScore: 0.94 },
    ];
    const newAudit = [
      {
        id: `aud-${Date.now()}`,
        actor: 'Addendum Diff Engine',
        role: 'System',
        message: `Inserted clause ${diff.reference_code} from ${diff.addendum_title} and flagged for SME verification.`,
        version: '1.0',
        timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      },
    ];

    db.prepare(
      `INSERT INTO ComplianceRequirements (id, tenant_id, reference_code, section, requirement_text, status, match_score, matched_source, flagged_for_addendum_re_review, assigned_sme, due_date, escalation_triggered, tone, drafted_response, confidence_score, abstained, citations_json, approval_stage, audit_trail_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 0, ?, ?, ?, 0, ?, ?, ?)`
    ).run(
      newReqId,
      tenantId,
      String(diff.reference_code),
      'Mandatory Qualifications',
      String(diff.updated_text),
      'Compliant',
      94,
      'SOC2_TypeII_2025.pdf',
      'Elena Rostova',
      '2026-12-19',
      'Detailed Technical',
      'Apex Global Systems maintains an unqualified SOC 2 Type II attestation covering Security, Availability, and Confidentiality [Source: SOC2_TypeII_2025.pdf, Page 1].',
      0.94,
      JSON.stringify(newCitations),
      'SME Draft Completion',
      JSON.stringify(newAudit)
    );

    res.json({ id: diff.id, applied: true, newRequirementId: newReqId });
  });

  app.get('/api/workspace/files', requireJwtAuth, (_req, res) => {
    try {
      const files = collectWorkspaceFiles();
      res.json({ files });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to inspect workspace files.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/demo-video', requireJwtAuth, (_req, res) => {
    const videoPath = path.resolve(process.cwd(), 'Document', 'TenderForge_Demo_Walkthrough.mp4');
    if (!fs.existsSync(videoPath)) {
      res.status(404).json({ error: 'Demo video file not found in Document folder.' });
      return;
    }
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', 'inline; filename="TenderForge_Demo_Walkthrough.mp4"');
    res.sendFile(videoPath);
  });

  app.get('/api/prototype-deck', requireJwtAuth, (_req, res) => {
    const pdfPath = path.resolve(process.cwd(), 'Document', 'TenderForge_Prototype_Deck.pdf');
    if (!fs.existsSync(pdfPath)) {
      res.status(404).json({ error: 'Prototype deck PDF not found in Document folder.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="TenderForge_Prototype_Deck.pdf"');
    res.sendFile(pdfPath);
  });

  app.post('/api/rag/draft', requireJwtAuth, async (req: AuthedRequest, res) => {
    try {
      const { requirementId, requirementText, referenceCode, tone, approvedChunks } = req.body as {
        requirementId?: string;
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

      if (requirementId) {
        const status = parsed.abstained
          ? 'Needs Verification'
          : parsed.confidenceScore >= 0.85
          ? 'Compliant'
          : 'Partially Compliant';
        db.prepare(
          `UPDATE ComplianceRequirements
           SET drafted_response = ?, confidence_score = ?, abstained = ?, citations_json = ?, match_score = ?, status = ?, tone = ?
           WHERE id = ? AND tenant_id = ?`
        ).run(
          parsed.draftedText,
          parsed.confidenceScore,
          parsed.abstained ? 1 : 0,
          JSON.stringify(parsed.citations ?? []),
          Math.round(parsed.confidenceScore * 100),
          status,
          tone,
          requirementId,
          req.authClaims!.tenant_id
        );
      }

      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'RAG drafting failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/rfp/parse', requireJwtAuth, async (req: AuthedRequest, res) => {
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

      const items = JSON.parse((response.text ?? '[]').trim()) as Array<{
        referenceCode: string;
        section: string;
        requirementText: string;
        status: string;
        matchScore: number;
        matchedSource?: string;
      }>;

      const tenantId = req.authClaims!.tenant_id;
      const insertReq = db.prepare(
        `INSERT INTO ComplianceRequirements (id, tenant_id, reference_code, section, requirement_text, status, match_score, matched_source, flagged_for_addendum_re_review, assigned_sme, due_date, escalation_triggered, tone, drafted_response, confidence_score, abstained, citations_json, approval_stage, audit_trail_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`
      );

      const insertedItems: Array<{
        id: string;
        referenceCode: string;
        section: string;
        requirementText: string;
        status: string;
        matchScore: number;
        matchedSource?: string;
      }> = [];

      for (const item of items) {
        const reqId = `req-${crypto.randomUUID().slice(0, 8)}`;
        insertReq.run(
          reqId,
          tenantId,
          item.referenceCode,
          item.section,
          item.requirementText,
          item.status,
          item.matchScore,
          item.matchedSource || 'None',
          'Priya Nair',
          '2026-12-20',
          'Detailed Technical',
          '',
          item.matchScore / 100,
          item.matchScore < 70 ? 1 : 0,
          '[]',
          'SME Draft Completion',
          JSON.stringify([
            {
              id: `aud-${Date.now()}`,
              actor: 'RFP Parser',
              role: 'System',
              message: `Extracted requirement ${item.referenceCode} from ingested tender document.`,
              version: '1.0',
              timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            },
          ])
        );
        insertedItems.push({ ...item, id: reqId });
      }

      db.prepare(
        'UPDATE TenantOrganizations SET monthly_rfps_parsed = monthly_rfps_parsed + 1 WHERE id = ?'
      ).run(tenantId);

      res.json({ items: insertedItems });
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
    console.log(`TenderForge server listening on http://localhost:${PORT} (SQL: ${sqlDbPath})`);
  });
}

startServer();
