import { configureStore, createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { authorizedFetch } from '../services/apiClient';
import type {
  ApprovalStage,
  ComplianceRequirement,
  UserRole,
  VaultDocument,
  VaultLifecycleState,
} from '../types/rfp';
import authReducer from './authSlice';

interface RfpEngineState {
  activeRole: UserRole;
  tenantName: string;
  subscriptionTier: 'Starter' | 'Professional' | 'Enterprise';
  vaultDocuments: VaultDocument[];
  requirements: ComplianceRequirement[];
  selectedRequirementId: string;
  loadingFromDb: boolean;
  dbError: string | null;
}

const initialState: RfpEngineState = {
  activeRole: 'ProposalManager',
  tenantName: 'Apex Global Systems',
  subscriptionTier: 'Enterprise',
  vaultDocuments: [],
  requirements: [],
  selectedRequirementId: '',
  loadingFromDb: false,
  dbError: null,
};

export const fetchWorkspaceFromSqlDb = createAsyncThunk(
  'rfpEngine/fetchWorkspaceFromSqlDb',
  async (_, { rejectWithValue }) => {
    const [vaultRes, projectsRes] = await Promise.all([
      authorizedFetch('/api/v1/vault/documents'),
      authorizedFetch('/api/v1/rfp/projects'),
    ]);

    if (!vaultRes.ok || !projectsRes.ok) {
      return rejectWithValue('Unable to fetch workspace data from SQL API.');
    }

    const vaultDocuments = (await vaultRes.json()) as VaultDocument[];
    const projects = (await projectsRes.json()) as Array<{ id: string }>;

    let requirements: ComplianceRequirement[] = [];
    if (projects.length > 0) {
      const matrixRes = await authorizedFetch(
        `/api/v1/rfp/projects/${projects[0].id}/compliance-matrix`
      );
      if (matrixRes.ok) {
        requirements = (await matrixRes.json()) as ComplianceRequirement[];
      }
    }

    return { vaultDocuments, requirements };
  }
);

export const persistVaultLifecycle = createAsyncThunk(
  'rfpEngine/persistVaultLifecycle',
  async (payload: { id: string; lifecycleState: VaultLifecycleState }) => {
    await authorizedFetch(`/api/v1/vault/documents/${payload.id}/lifecycle`, {
      method: 'PATCH',
      body: JSON.stringify({ lifecycleState: payload.lifecycleState }),
    });
    return payload;
  }
);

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
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspaceFromSqlDb.pending, (state) => {
        state.loadingFromDb = true;
        state.dbError = null;
      })
      .addCase(fetchWorkspaceFromSqlDb.fulfilled, (state, action) => {
        state.loadingFromDb = false;
        state.vaultDocuments = action.payload.vaultDocuments;
        state.requirements = action.payload.requirements;
        state.selectedRequirementId = action.payload.requirements[0]?.id ?? '';
      })
      .addCase(fetchWorkspaceFromSqlDb.rejected, (state, action) => {
        state.loadingFromDb = false;
        state.dbError = String(action.payload ?? 'SQL fetch failed.');
      })
      .addCase(persistVaultLifecycle.fulfilled, (state, action) => {
        const doc = state.vaultDocuments.find((d) => d.id === action.payload.id);
        if (doc) doc.lifecycleState = action.payload.lifecycleState;
      });
  },
});

export const {
  setActiveRole,
  updateVaultLifecycle,
  selectRequirement,
  advanceApprovalStage,
} = rfpEngineSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rfpEngine: rfpEngineSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
