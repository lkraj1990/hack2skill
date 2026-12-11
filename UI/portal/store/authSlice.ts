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
  // JWT tokens held strictly in Redux memory (never persisted in localStorage/sessionStorage)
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

interface AuthEnvelope {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
  user: AuthUser;
}

export const loginUser = createAsyncThunk<
  AuthEnvelope,
  { email: string; password: string },
  { rejectValue: string }
>('auth/loginUser', async (payload, { rejectWithValue }) => {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    return rejectWithValue(data.error || 'Sign in failed.');
  }
  return data as AuthEnvelope;
});

export const registerUser = createAsyncThunk<
  AuthEnvelope,
  { email: string; fullName: string; password: string; role: UserRole },
  { rejectValue: string }
>('auth/registerUser', async (payload, { rejectWithValue }) => {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    return rejectWithValue(data.error || 'Registration failed.');
  }
  return data as AuthEnvelope;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSessionTokens(state, action: PayloadAction<AuthEnvelope>) {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.expiresAtUtc = action.payload.expiresAtUtc;
      state.user = action.payload.user;
      state.error = null;
    },
    clearSession(state) {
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
        state.error = action.payload ?? 'Sign in failed.';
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
        state.error = action.payload ?? 'Account creation failed.';
      });
  },
});

export const { setSessionTokens, clearSession } = authSlice.actions;
export default authSlice.reducer;
