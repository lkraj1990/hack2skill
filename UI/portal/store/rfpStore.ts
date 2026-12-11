import { configureStore, createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { authorizedFetch } from '../services/apiClient';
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
import authReducer from './authSlice';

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
  loadingFromSql: boolean;
  sqlError: string | null;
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
  loadingFromSql: false,
  sqlError: null,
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
  vaultDocuments: [],
  requirements: [],
  selectedRequirementId: '',
  addendumDiffs: [],
  gaps: [],
};

export const fetchWorkspaceFromSql = createAsyncThunk(
  'rfp/fetchWorkspaceFromSql',
  async (_, { rejectWithValue }) => {
    const res = await authorizedFetch('/api/workspace/bootstrap');
    const data = await res.json();
    if (!res.ok) {
      return rejectWithValue(data.error || 'Failed to fetch workspace from SQL database.');
    }
    return data as {
      tenant: TenantWorkspace | null;
      vaultDocuments: VaultDocument[];
      requirements: ComplianceRequirement[];
      addendumDiffs: AddendumDiffItem[];
      gaps: ComplianceGapItem[];
    };
  }
);

export const ingestVaultDocToSql = createAsyncThunk(
  'rfp/ingestVaultDocToSql',
  async (doc: VaultDocument) => {
    const res = await authorizedFetch('/api/vault/documents', {
      method: 'POST',
      body: JSON.stringify(doc),
    });
    if (!res.ok) throw new Error('Failed to insert vault document into SQL.');
    return (await res.json()) as VaultDocument;
  }
);

export const updateVaultLifecycleInSql = createAsyncThunk(
  'rfp/updateVaultLifecycleInSql',
  async (payload: { id: string; lifecycleState: VaultLifecycleState }) => {
    await authorizedFetch(`/api/vault/documents/${payload.id}/lifecycle`, {
      method: 'PATCH',
      body: JSON.stringify({ lifecycleState: payload.lifecycleState }),
    });
    return payload;
  }
);

export const toggleGapInSql = createAsyncThunk(
  'rfp/toggleGapInSql',
  async (id: string) => {
    const res = await authorizedFetch(`/api/gaps/${id}/toggle`, { method: 'PATCH' });
    const data = await res.json();
    return { id, resolved: Boolean(data.resolved) };
  }
);

export const syncRequirementToSql = createAsyncThunk(
  'rfp/syncRequirementToSql',
  async (req: Partial<ComplianceRequirement> & { id: string }) => {
    await authorizedFetch(`/api/workflow/requirements/${req.id}`, {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
    return req;
  }
);

export const updateTenantTierInSql = createAsyncThunk(
  'rfp/updateTenantTierInSql',
  async (tier: SubscriptionTier) => {
    const limits =
      tier === 'Starter'
        ? { seatsLimit: 5, monthlyRfpLimit: 5, storageLimitGb: 10 }
        : tier === 'Professional'
        ? { seatsLimit: 20, monthlyRfpLimit: 25, storageLimitGb: 100 }
        : { seatsLimit: 100, monthlyRfpLimit: 999, storageLimitGb: 1024 };
    await authorizedFetch('/api/admin/tier', {
      method: 'PATCH',
      body: JSON.stringify({ tier, ...limits }),
    });
    return { tier, ...limits };
  }
);

export const applyAddendumDiffInSql = createAsyncThunk(
  'rfp/applyAddendumDiffInSql',
  async (diffId: string) => {
    const res = await authorizedFetch(`/api/addendum/${diffId}/apply`, {
      method: 'PATCH',
    });
    const data = (await res.json()) as {
      id: string;
      applied: boolean;
      newRequirementId?: string;
    };
    return { diffId, newRequirementId: data.newRequirementId };
  }
);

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
          id?: string;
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
          id: item.id || `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspaceFromSql.pending, (state) => {
        state.loadingFromSql = true;
        state.sqlError = null;
      })
      .addCase(fetchWorkspaceFromSql.fulfilled, (state, action) => {
        state.loadingFromSql = false;
        if (action.payload.tenant) state.tenant = action.payload.tenant;
        state.vaultDocuments = action.payload.vaultDocuments;
        state.requirements = action.payload.requirements;
        state.addendumDiffs = action.payload.addendumDiffs;
        state.gaps = action.payload.gaps;
        if (!state.selectedRequirementId && action.payload.requirements.length > 0) {
          state.selectedRequirementId = action.payload.requirements[0].id;
        }
      })
      .addCase(fetchWorkspaceFromSql.rejected, (state, action) => {
        state.loadingFromSql = false;
        state.sqlError = String(action.payload ?? 'SQL fetch failed.');
      })
      .addCase(ingestVaultDocToSql.fulfilled, (state, action) => {
        state.vaultDocuments.unshift(action.payload);
      })
      .addCase(updateVaultLifecycleInSql.fulfilled, (state, action) => {
        const doc = state.vaultDocuments.find((d) => d.id === action.payload.id);
        if (doc) doc.lifecycleState = action.payload.lifecycleState;
      })
      .addCase(toggleGapInSql.fulfilled, (state, action) => {
        const gap = state.gaps.find((g) => g.id === action.payload.id);
        if (gap) gap.resolved = action.payload.resolved;
      })
      .addCase(updateTenantTierInSql.fulfilled, (state, action) => {
        state.tenant.tier = action.payload.tier;
        state.tenant.seatsLimit = action.payload.seatsLimit;
        state.tenant.monthlyRfpLimit = action.payload.monthlyRfpLimit;
        state.tenant.storageLimitGb = action.payload.storageLimitGb;
      })
      .addCase(applyAddendumDiffInSql.fulfilled, (state, action) => {
        const diff = state.addendumDiffs.find((d) => d.id === action.payload.diffId);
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
            id: action.payload.newRequirementId || `req-${Date.now()}`,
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
      });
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

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rfp: rfpSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
