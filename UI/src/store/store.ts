import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
  ApprovalStage,
  ComplianceRequirement,
  UserRole,
  VaultDocument,
  VaultLifecycleState,
} from '../types/rfp';

interface RfpEngineState {
  activeRole: UserRole;
  tenantName: string;
  subscriptionTier: 'Starter' | 'Professional' | 'Enterprise';
  vaultDocuments: VaultDocument[];
  requirements: ComplianceRequirement[];
  selectedRequirementId: string;
}

const initialState: RfpEngineState = {
  activeRole: 'ProposalManager',
  tenantName: 'Apex Global Systems',
  subscriptionTier: 'Enterprise',
  vaultDocuments: [
    {
      id: 'v-1',
      fileName: 'ISO_27001_Cert_2024.pdf',
      category: 'Certificate',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Financial Services'],
      clientSizeTier: 'Enterprise',
      dealValueRangeUsd: '$1M - $25M',
      domainTags: ['ISO 27001', 'Information Security'],
      expiresAt: '2026-12-28',
      daysUntilExpiry: 18,
      excerpt: 'Certified ISO/IEC 27001:2022 Information Security Management System across cloud operations.',
    },
    {
      id: 'v-2',
      fileName: 'Security_Overview_2024.pdf',
      category: 'Proposal',
      lifecycleState: 'Approved',
      targetSectors: ['IT Services', 'Public Sector'],
      clientSizeTier: 'GovernmentPublicTender',
      dealValueRangeUsd: '$5M - $50M',
      domainTags: ['AES-256', 'TLS 1.3', 'Zero Trust'],
      excerpt: 'All stored data is encrypted using AES-256 at rest and TLS 1.3 in transit.',
    },
    {
      id: 'v-3',
      fileName: 'CV_John_Doe_2022.docx',
      category: 'CV',
      lifecycleState: 'Deprecated',
      targetSectors: ['IT Services'],
      clientSizeTier: 'Enterprise',
      dealValueRangeUsd: '$500K - $5M',
      domainTags: ['Lead Architect'],
      excerpt: 'Legacy resume superseded by 2026 credential packet.',
    },
  ],
  requirements: [
    {
      id: 'r-1',
      referenceCode: '3.1',
      section: 'Mandatory Qualifications',
      requirementText: 'ISO 27001 Certification required across all data processing facilities.',
      status: 'Compliant',
      matchScore: 98,
      matchedSource: 'ISO_27001_Cert_2024.pdf',
      flaggedForAddendumReReview: false,
      assignedSme: 'Jane Doe',
      dueDate: '2026-12-18',
      draftedResponse:
        'Apex Global Systems maintains active ISO/IEC 27001:2022 certification covering all cloud and managed infrastructure [Source: ISO_27001_Cert_2024.pdf, Page 2].',
      confidenceScore: 98,
      approvalStage: 'ComplianceLegalSignOff',
    },
    {
      id: 'r-2',
      referenceCode: '4.2',
      section: 'SLA Requirements',
      requirementText: 'Describe encryption at rest and in transit plus 99.95% uptime SLA.',
      status: 'PartiallyCompliant',
      matchScore: 84,
      matchedSource: 'Security_Overview_2024.pdf',
      flaggedForAddendumReReview: true,
      assignedSme: 'Marcus Vance',
      dueDate: '2026-12-16',
      approvalStage: 'SmeDraftCompletion',
    },
  ],
  selectedRequirementId: 'r-1',
};

const rfpEngineSlice = createSlice({
  name: 'rfpEngine',
  initialState,
  reducers: {
    setActiveRole(state, action: PayloadAction<UserRole>) {
      state.activeRole = action.payload;
    },
    updateVaultLifecycle(
      state,
      action: PayloadAction<{ id: string; lifecycleState: VaultLifecycleState }>
    ) {
      const doc = state.vaultDocuments.find((d) => d.id === action.payload.id);
      if (doc) doc.lifecycleState = action.payload.lifecycleState;
    },
    selectRequirement(state, action: PayloadAction<string>) {
      state.selectedRequirementId = action.payload;
    },
    advanceApprovalStage(
      state,
      action: PayloadAction<{ id: string; nextStage: ApprovalStage }>
    ) {
      const req = state.requirements.find((r) => r.id === action.payload.id);
      if (req) req.approvalStage = action.payload.nextStage;
    },
  },
});

export const {
  setActiveRole,
  updateVaultLifecycle,
  selectRequirement,
  advanceApprovalStage,
} = rfpEngineSlice.actions;

import authReducer from './authSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rfpEngine: rfpEngineSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
