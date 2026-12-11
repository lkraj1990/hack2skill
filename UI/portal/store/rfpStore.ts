import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
  AddendumDiffItem,
  ApprovalStage,
  ComplianceGapItem,
  ComplianceRequirement,
  ResponseTone,
  SubscriptionTier,
  TenantWorkspace,
  UserRole,
  VaultDocument,
  VaultLifecycleState,
} from '../types/rfp';

export type ActiveNavSection =
  | 'overview'
  | 'vault'
  | 'matrix'
  | 'drafting'
  | 'gaps-workflow'
  | 'export-admin'
  | 'codebase';

interface RfpStoreState {
  activeNav: ActiveNavSection;
  activeRole: UserRole;
  activeProjectTitle: string;
  buyerOrganization: string;
  submissionDeadline: string;
  tenant: TenantWorkspace;
  vaultDocuments: VaultDocument[];
  requirements: ComplianceRequirement[];
  selectedRequirementId: string;
  addendumDiffs: AddendumDiffItem[];
  gaps: ComplianceGapItem[];
}

const initialState: RfpStoreState = {
  activeNav: 'overview',
  activeRole: 'Proposal Manager',
  activeProjectTitle: 'Enterprise Cloud & Cold-Chain Telemetry RFP 2026',
  buyerOrganization: 'Meridian Logistics & Financial Corp',
  submissionDeadline: '2026-12-22',
  tenant: {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Apex Global Systems',
    tier: 'Enterprise',
    seatsUsed: 18,
    seatsLimit: 100,
    monthlyRfpsParsed: 14,
    monthlyRfpLimit: 999,
    storageUsedGb: 142,
    storageLimitGb: 1024,
    ssoProvider: 'Okta SAML 2.0 + Azure AD',
  },
  vaultDocuments: [
    {
      id: 'v-1',
      fileName: 'ISO_27001_Cert_2024.pdf',
      category: 'Certificate',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Financial Services'],
      clientSizeTier: 'Enterprise',
      dealValueRange: '$1M - $25M',
      domainTags: ['ISO 27001', 'Information Security', 'Audit'],
      expiresAt: '2026-12-28',
      daysUntilExpiry: 18,
      pageNumber: 2,
      paragraphNumber: 1,
      excerpt:
        'Apex Global Systems maintains an active ISO/IEC 27001:2022 Information Security Management System certified across all cloud production clusters and operational centers.',
    },
    {
      id: 'v-2',
      fileName: 'Security_Overview_2024.pdf',
      category: 'Proposal',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Public Sector', 'Financial Services'],
      clientSizeTier: 'Government / Public Tender',
      dealValueRange: '$5M - $50M',
      domainTags: ['AES-256', 'TLS 1.3', 'Zero Trust'],
      pageNumber: 12,
      paragraphNumber: 3,
      excerpt:
        'The platform enforces AES-256 bit encryption for all data at rest across relational database clusters and encrypted object storage buckets.',
    },
    {
      id: 'v-3',
      fileName: 'Infrastructure_Policy.docx',
      category: 'Legal SLA',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Logistics'],
      clientSizeTier: 'Enterprise',
      dealValueRange: '$1M - $25M',
      domainTags: ['TLS 1.3', 'High Availability', '99.95% SLA'],
      pageNumber: 4,
      paragraphNumber: 2,
      excerpt:
        'All data in transit is encrypted using TLS 1.3 protocol standards with automated certificate rotation. Enterprise tier deployments carry a 99.95% monthly uptime SLA backed by 24/7 L3 escalation.',
    },
    {
      id: 'v-4',
      fileName: 'Logistics_Fleet_v2.docx',
      category: 'Case Study',
      lifecycleState: 'Approved',
      targetSectors: ['Logistics'],
      clientSizeTier: 'Mid-Market',
      dealValueRange: '$500K - $5M',
      domainTags: ['Cold Chain', 'Telemetry', 'Fleet Operations'],
      pageNumber: 7,
      paragraphNumber: 4,
      excerpt:
        'Current regional cold-chain deployment operates 320 GPS-monitored refrigerated transport units with continuous thermal telemetry.',
    },
    {
      id: 'v-5',
      fileName: 'SOC2_TypeII_2025.pdf',
      category: 'Certificate',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Financial Services'],
      clientSizeTier: 'Enterprise',
      dealValueRange: '$1M - $50M',
      domainTags: ['SOC 2 Type II', 'Compliance'],
      expiresAt: '2027-01-29',
      daysUntilExpiry: 50,
      pageNumber: 1,
      paragraphNumber: 2,
      excerpt:
        'Unqualified SOC 2 Type II attestation report covering Security, Availability, and Confidentiality trust service criteria.',
    },
    {
      id: 'v-6',
      fileName: 'Tax_Clearance_22.pdf',
      category: 'Financial',
      lifecycleState: 'Deprecated',
      targetSectors: ['Public Sector'],
      clientSizeTier: 'Government / Public Tender',
      dealValueRange: '$1M - $10M',
      domainTags: ['Tax Clearance', 'Statutory'],
      expiresAt: '2026-12-15',
      daysUntilExpiry: 5,
      pageNumber: 1,
      paragraphNumber: 1,
      excerpt: 'Historical FY 2022-23 tax clearance certificate pending FY 2025-26 upload.',
    },
    {
      id: 'v-7',
      fileName: 'CV_John_Doe_2022.docx',
      category: 'CV',
      lifecycleState: 'Draft',
      targetSectors: ['IT Services'],
      clientSizeTier: 'Enterprise',
      dealValueRange: '$1M - $15M',
      domainTags: ['Lead Architect', 'Cloud Migration'],
      pageNumber: 1,
      paragraphNumber: 1,
      excerpt: 'Unverified draft resume update for Lead Cloud Architect.',
    },
  ],
  requirements: [
    {
      id: 'req-1',
      referenceCode: '3.1',
      section: 'Mandatory Qualifications',
      requirementText:
        'Vendor must hold an active ISO 27001 certification across all data processing facilities.',
      status: 'Compliant',
      matchScore: 98,
      matchedSource: 'ISO_27001_Cert_2024.pdf',
      flaggedForAddendumReReview: false,
      assignedSme: 'Priya Nair',
      dueDate: '2026-12-17',
      escalationTriggered: false,
      tone: 'Detailed Technical',
      draftedResponse:
        'Apex Global Systems maintains an active ISO/IEC 27001:2022 Information Security Management System certified across all cloud production clusters and operational centers [Source: ISO_27001_Cert_2024.pdf, Page 2].',
      confidenceScore: 0.98,
      abstained: false,
      citations: [
        {
          fileName: 'ISO_27001_Cert_2024.pdf',
          pageNumber: 2,
          paragraphNumber: 1,
          relevanceScore: 0.98,
        },
      ],
      approvalStage: 'Compliance / Legal Sign-off',
      auditTrail: [
        {
          id: 'aud-1',
          actor: 'RAG Engine',
          role: 'System Draft',
          message: 'Generated grounded response using ISO_27001_Cert_2024.pdf (Confidence: 98%).',
          version: '1.0',
          timestampUtc: '2026-12-09 09:15 UTC',
        },
        {
          id: 'aud-2',
          actor: 'Priya Nair',
          role: 'Subject Matter Expert (SME)',
          message: 'Verified ISO certificate scope covers EU and US production clusters.',
          version: '1.1',
          timestampUtc: '2026-12-09 14:20 UTC',
        },
      ],
    },
    {
      id: 'req-2',
      referenceCode: '3.2',
      section: 'Technical Specifications',
      requirementText:
        'Minimum 500 cold storage trucks equipped with live thermal telemetry and automated compliance logs.',
      status: 'Needs Verification',
      matchScore: 42,
      matchedSource: 'Logistics_Fleet_v2.docx',
      flaggedForAddendumReReview: false,
      assignedSme: 'David Chen',
      dueDate: '2026-12-14',
      escalationTriggered: true,
      tone: 'Detailed Technical',
      draftedResponse: '[MISSING EVIDENCE GAP FLAGGED]',
      confidenceScore: 0.42,
      abstained: true,
      citations: [],
      approvalStage: 'SME Draft Completion',
      auditTrail: [
        {
          id: 'aud-3',
          actor: 'RAG Engine',
          role: 'System Guardrail',
          message:
            'Abstained from drafting (relevance 42% < 70% threshold). Vault shows 320 units vs 500 required.',
          version: '1.0',
          timestampUtc: '2026-12-09 10:02 UTC',
        },
      ],
    },
    {
      id: 'req-3',
      referenceCode: '4.1',
      section: 'Technical Specifications',
      requirementText: 'Describe your data encryption standards at rest and in transit.',
      status: 'Compliant',
      matchScore: 96,
      matchedSource: 'Security_Overview_2024.pdf',
      flaggedForAddendumReReview: false,
      assignedSme: 'Jane Doe',
      dueDate: '2026-12-18',
      escalationTriggered: false,
      tone: 'Detailed Technical',
      draftedResponse:
        'The platform enforces AES-256 bit encryption for all data at rest across relational database clusters and encrypted object storage buckets [Source: Security_Overview_2024.pdf, Page 12]. All data in transit is encrypted using TLS 1.3 protocol standards with automated certificate rotation [Source: Infrastructure_Policy.docx, Page 4].',
      confidenceScore: 0.96,
      abstained: false,
      citations: [
        {
          fileName: 'Security_Overview_2024.pdf',
          pageNumber: 12,
          paragraphNumber: 3,
          relevanceScore: 0.96,
        },
        {
          fileName: 'Infrastructure_Policy.docx',
          pageNumber: 4,
          paragraphNumber: 2,
          relevanceScore: 0.93,
        },
      ],
      approvalStage: 'Executive Approval Gate',
      auditTrail: [
        {
          id: 'aud-4',
          actor: 'RAG Engine',
          role: 'System Draft',
          message:
            'Synthesized multi-source response from Security_Overview_2024.pdf & Infrastructure_Policy.docx.',
          version: '1.0',
          timestampUtc: '2026-12-08 16:40 UTC',
        },
        {
          id: 'aud-5',
          actor: 'Elena Rostova',
          role: 'Compliance / Legal Reviewer',
          message: 'Validated AES-256 & TLS 1.3 representations against Infosec policy.',
          version: '1.1',
          timestampUtc: '2026-12-09 11:05 UTC',
        },
      ],
    },
    {
      id: 'req-4',
      referenceCode: '4.2',
      section: 'SLA Requirements',
      requirementText:
        'Provide 24/7 on-site L3 engineer support and commit to a 99.95% monthly platform availability SLA.',
      status: 'Partially Compliant',
      matchScore: 78,
      matchedSource: 'Infrastructure_Policy.docx',
      flaggedForAddendumReReview: true,
      assignedSme: 'Jane Doe',
      dueDate: '2026-12-15',
      escalationTriggered: true,
      tone: 'Detailed Technical',
      draftedResponse:
        'Enterprise tier deployments carry a 99.95% monthly uptime SLA backed by 24/7 L3 remote engineering escalation [Source: Infrastructure_Policy.docx, Page 4].',
      confidenceScore: 0.84,
      abstained: false,
      citations: [
        {
          fileName: 'Infrastructure_Policy.docx',
          pageNumber: 4,
          paragraphNumber: 2,
          relevanceScore: 0.84,
        },
      ],
      approvalStage: 'SME Draft Completion',
      auditTrail: [
        {
          id: 'aud-6',
          actor: 'RAG Engine',
          role: 'System Draft',
          message: 'Engine generated response using Infrastructure_Policy.docx (Confidence: 84%).',
          version: '1.0',
          timestampUtc: '2026-12-09 14:32 UTC',
        },
        {
          id: 'aud-7',
          actor: 'Jane Doe',
          role: 'Subject Matter Expert (SME)',
          message: 'Updated SLA target from 99.9% to 99.95% to align with enterprise tier.',
          version: '1.2',
          timestampUtc: '2026-12-10 08:15 UTC',
        },
      ],
    },
  ],
  selectedRequirementId: 'req-3',
  addendumDiffs: [
    {
      id: 'diff-1',
      addendumTitle: 'Corrigendum #2 — Issued 2026-12-10',
      referenceCode: '4.2',
      changeType: 'Edited',
      previousText:
        'Provide remote L3 engineer support during business hours and commit to 99.9% monthly uptime SLA.',
      updatedText:
        'Provide 24/7 on-site L3 engineer support and commit to a 99.95% monthly platform availability SLA.',
      applied: true,
    },
    {
      id: 'diff-2',
      addendumTitle: 'Corrigendum #2 — Issued 2026-12-10',
      referenceCode: '5.4',
      changeType: 'Inserted',
      previousText: 'No prior clause in base tender package.',
      updatedText:
        'All subcontractors processing buyer PII must hold valid SOC 2 Type II attestation prior to contract award.',
      applied: false,
    },
  ],
  gaps: [
    {
      id: 'gap-1',
      mandatoryRequirement: 'Tax Clearance Certificate (FY 25-26)',
      identifiedVaultMatch: 'Tax_Clearance_22.pdf',
      expiryOrStatus: 'Deprecated / Expiring in 5d',
      actionRequired: 'Upload current FY tax clearance certificate',
      resolved: false,
    },
    {
      id: 'gap-2',
      mandatoryRequirement: 'ISO 9001 Quality Management Certificate',
      identifiedVaultMatch: 'None',
      expiryOrStatus: 'Missing',
      actionRequired: 'Request signed certificate from Quality SME',
      resolved: false,
    },
    {
      id: 'gap-3',
      mandatoryRequirement: 'Lead Cloud Architect Resume (Updated 2026)',
      identifiedVaultMatch: 'CV_John_Doe_2022.docx',
      expiryOrStatus: 'Draft (Excluded from RAG)',
      actionRequired: 'Approve updated resume in Knowledge Vault',
      resolved: false,
    },
    {
      id: 'gap-4',
      mandatoryRequirement: '500 Cold Storage Fleet Capacity Proof (Ref 3.2)',
      identifiedVaultMatch: 'Logistics_Fleet_v2.docx (320 units)',
      expiryOrStatus: 'Insufficient Coverage (42%)',
      actionRequired: 'Confirm partner fleet addendum with Operations',
      resolved: false,
    },
  ],
};

const rfpSlice = createSlice({
  name: 'rfp',
  initialState,
  reducers: {
    setActiveNav(state, action: PayloadAction<ActiveNavSection>) {
      state.activeNav = action.payload;
    },
    setActiveRole(state, action: PayloadAction<UserRole>) {
      state.activeRole = action.payload;
    },
    addVaultDocument(state, action: PayloadAction<VaultDocument>) {
      state.vaultDocuments.unshift(action.payload);
    },
    setVaultLifecycle(
      state,
      action: PayloadAction<{ id: string; lifecycleState: VaultLifecycleState }>
    ) {
      const doc = state.vaultDocuments.find((d) => d.id === action.payload.id);
      if (doc) doc.lifecycleState = action.payload.lifecycleState;
    },
    selectRequirement(state, action: PayloadAction<string>) {
      state.selectedRequirementId = action.payload;
    },
    setRequirementTone(
      state,
      action: PayloadAction<{ id: string; tone: ResponseTone }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (req) req.tone = action.payload.tone;
    },
    applyRagDraftResult(
      state,
      action: PayloadAction<{
        id: string;
        draftedText: string;
        confidenceScore: number;
        abstained: boolean;
        citations: ComplianceRequirement['citations'];
      }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (!req) return;
      req.draftedResponse = action.payload.draftedText;
      req.confidenceScore = action.payload.confidenceScore;
      req.abstained = action.payload.abstained;
      req.citations = action.payload.citations;
      req.matchScore = Math.round(action.payload.confidenceScore * 100);
      req.status = action.payload.abstained
        ? 'Needs Verification'
        : action.payload.confidenceScore >= 0.85
        ? 'Compliant'
        : 'Partially Compliant';
      req.auditTrail.push({
        id: `aud-${Date.now()}`,
        actor: 'Grounded RAG Engine',
        role: 'AI Drafting',
        message: action.payload.abstained
          ? `Abstained (${Math.round(action.payload.confidenceScore * 100)}% < 70% threshold) and injected gap flag.`
          : `Drafted ${req.tone} response with ${action.payload.citations.length} inline source citations (${Math.round(action.payload.confidenceScore * 100)}%).`,
        version: `1.${req.auditTrail.length}`,
        timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      });
    },
    updateDraftTextManual(
      state,
      action: PayloadAction<{ id: string; draftedResponse: string }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (req) req.draftedResponse = action.payload.draftedResponse;
    },
    addAuditComment(
      state,
      action: PayloadAction<{ id: string; message: string }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (!req || !action.payload.message.trim()) return;
      req.auditTrail.push({
        id: `aud-${Date.now()}`,
        actor: state.activeRole === 'Proposal Manager' ? 'Alex Rivera' : state.activeRole,
        role: state.activeRole,
        message: action.payload.message.trim(),
        version: `1.${req.auditTrail.length}`,
        timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      });
    },
    advanceApprovalGate(state, action: PayloadAction<string>) {
      const req = state.requirements.find((r) => r.id === action.payload);
      if (!req) return;
      const order: ApprovalStage[] = [
        'SME Draft Completion',
        'Compliance / Legal Sign-off',
        'Executive Approval Gate',
        'Ready for Export',
      ];
      const idx = order.indexOf(req.approvalStage);
      if (idx >= 0 && idx < order.length - 1) {
        const next = order[idx + 1];
        req.approvalStage = next;
        req.flaggedForAddendumReReview = false;
        req.auditTrail.push({
          id: `aud-${Date.now()}`,
          actor: state.activeRole,
          role: state.activeRole,
          message: `Approved gate transition to "${next}".`,
          version: `1.${req.auditTrail.length}`,
          timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
        });
      }
    },
    assignSmeToRequirement(
      state,
      action: PayloadAction<{ id: string; assignedSme: string; dueDate: string }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (req) {
        req.assignedSme = action.payload.assignedSme;
        req.dueDate = action.payload.dueDate;
      }
    },
    applyAddendumDiffToMatrix(state, action: PayloadAction<string>) {
      const diff = state.addendumDiffs.find((d) => d.id === action.payload);
      if (!diff || diff.applied) return;
      diff.applied = true;
      const existing = state.requirements.find(
        (r) => r.referenceCode === diff.referenceCode
      );
      if (existing) {
        existing.requirementText = diff.updatedText;
        existing.flaggedForAddendumReReview = true;
        existing.status = 'Needs Verification';
      } else {
        state.requirements.push({
          id: `req-${Date.now()}`,
          referenceCode: diff.referenceCode,
          section: 'Mandatory Qualifications',
          requirementText: diff.updatedText,
          status: 'Compliant',
          matchScore: 94,
          matchedSource: 'SOC2_TypeII_2025.pdf',
          flaggedForAddendumReReview: true,
          assignedSme: 'Elena Rostova',
          dueDate: '2026-12-19',
          escalationTriggered: false,
          tone: 'Detailed Technical',
          draftedResponse:
            'Apex Global Systems maintains an unqualified SOC 2 Type II attestation covering Security, Availability, and Confidentiality [Source: SOC2_TypeII_2025.pdf, Page 1].',
          confidenceScore: 0.94,
          abstained: false,
          citations: [
            {
              fileName: 'SOC2_TypeII_2025.pdf',
              pageNumber: 1,
              paragraphNumber: 2,
              relevanceScore: 0.94,
            },
          ],
          approvalStage: 'SME Draft Completion',
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              actor: 'Addendum Diff Engine',
              role: 'System',
              message: `Inserted clause ${diff.referenceCode} from ${diff.addendumTitle} and flagged for SME verification.`,
              version: '1.0',
              timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            },
          ],
        });
      }
    },
    appendParsedRequirements(
      state,
      action: PayloadAction<
        Array<{
          referenceCode: string;
          section: ComplianceRequirement['section'];
          requirementText: string;
          status: ComplianceRequirement['status'];
          matchScore: number;
          matchedSource?: string;
        }>
      >
    ) {
      for (const item of action.payload) {
        state.requirements.push({
          id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          referenceCode: item.referenceCode,
          section: item.section,
          requirementText: item.requirementText,
          status: item.status,
          matchScore: item.matchScore,
          matchedSource: item.matchedSource || 'None',
          flaggedForAddendumReReview: false,
          assignedSme: 'Priya Nair',
          dueDate: '2026-12-20',
          escalationTriggered: false,
          tone: 'Detailed Technical',
          draftedResponse: '',
          confidenceScore: item.matchScore / 100,
          abstained: item.matchScore < 70,
          citations: [],
          approvalStage: 'SME Draft Completion',
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              actor: 'RFP Parser',
              role: 'System',
              message: `Extracted requirement ${item.referenceCode} from ingested tender document.`,
              version: '1.0',
              timestampUtc: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            },
          ],
        });
      }
      state.tenant.monthlyRfpsParsed += 1;
    },
    toggleGapResolved(state, action: PayloadAction<string>) {
      const gap = state.gaps.find((g) => g.id === action.payload);
      if (gap) gap.resolved = !gap.resolved;
    },
    setSubscriptionTier(state, action: PayloadAction<SubscriptionTier>) {
      state.tenant.tier = action.payload;
      if (action.payload === 'Starter') {
        state.tenant.seatsLimit = 5;
        state.tenant.monthlyRfpLimit = 5;
        state.tenant.storageLimitGb = 10;
      } else if (action.payload === 'Professional') {
        state.tenant.seatsLimit = 20;
        state.tenant.monthlyRfpLimit = 25;
        state.tenant.storageLimitGb = 100;
      } else {
        state.tenant.seatsLimit = 100;
        state.tenant.monthlyRfpLimit = 999;
        state.tenant.storageLimitGb = 1024;
      }
    },
  },
});

export const {
  setActiveNav,
  setActiveRole,
  addVaultDocument,
  setVaultLifecycle,
  selectRequirement,
  setRequirementTone,
  applyRagDraftResult,
  updateDraftTextManual,
  addAuditComment,
  advanceApprovalGate,
  assignSmeToRequirement,
  applyAddendumDiffToMatrix,
  appendParsedRequirements,
  toggleGapResolved,
  setSubscriptionTier,
} = rfpSlice.actions;

import authReducer from './authSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rfp: rfpSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
