import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { UserRole } from '../types/rfp';

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: UserRole;
}

interface AuthState {
  // Stored strictly in Redux memory (never in localStorage/sessionStorage)
  accessToken: string | null;
  refreshToken: string | null;
  expiresAtUtc: string | null;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  accessToken: null,
  refreshToken: null,
  expiresAtUtc: null,
  user: null,
  loading: false,
  error: null,
};

const apiRoles: Record<UserRole, number> = {
  ProposalManager: 0,
  SubjectMatterExpert: 1,
  ComplianceLegalReviewer: 2,
  ExecutiveApprover: 3,
  SuperAdmin: 4,
};

export interface AuthEnvelope {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
  user: Omit<AuthUser, 'role'> & { role: number };
}

export function normalizeAuthEnvelope(data: AuthEnvelope) {
  const role = (Object.keys(apiRoles) as UserRole[]).find((key) => apiRoles[key] === data.user.role);
  if (!role) throw new Error('Authentication service returned an unknown user role.');
  return { ...data, user: { ...data.user, role } };
}

async function authenticate(url: string, payload: object) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    if (res.headers.get('content-type')?.includes('application/json')) {
      const data = await res.json();
      throw new Error(data.message || `Authentication failed (${res.status}).`);
    }
    throw new Error(`Authentication service failed (${res.status}). Check that the API is running.`);
  }
  const data: AuthEnvelope = await res.json();
  return normalizeAuthEnvelope(data);
}

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload: { email: string; password: string }) =>
    authenticate('/api/v1/auth/login', payload)
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload: { email: string; fullName: string; password: string; role: UserRole }) => {
    return authenticate('/api/v1/auth/register', { ...payload, role: apiRoles[payload.role] });
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSessionTokens(
      state,
      action: PayloadAction<{
        accessToken: string;
        refreshToken: string;
        expiresAtUtc: string;
        user: AuthUser;
      }>
    ) {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.expiresAtUtc = action.payload.expiresAtUtc;
      state.user = action.payload.user;
      state.error = null;
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.expiresAtUtc = null;
      state.user = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.accessToken = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        state.expiresAtUtc = action.payload.expiresAtUtc;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Authentication error.';
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.accessToken = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        state.expiresAtUtc = action.payload.expiresAtUtc;
        state.user = action.payload.user;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Registration error.';
      });
  },
});

export const { setSessionTokens, logout } = authSlice.actions;
export default authSlice.reducer;
