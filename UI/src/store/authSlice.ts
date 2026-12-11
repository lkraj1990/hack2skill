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

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message || 'Sign in failed.');
    return data as {
      accessToken: string;
      refreshToken: string;
      expiresAtUtc: string;
      user: AuthUser;
    };
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (
    payload: { email: string; fullName: string; password: string; role: UserRole },
    { rejectWithValue }
  ) => {
    const res = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message || 'Registration failed.');
    return data as {
      accessToken: string;
      refreshToken: string;
      expiresAtUtc: string;
      user: AuthUser;
    };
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
        state.error = String(action.payload ?? 'Authentication error.');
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
        state.error = String(action.payload ?? 'Registration error.');
      });
  },
});

export const { setSessionTokens, logout } = authSlice.actions;
export default authSlice.reducer;
