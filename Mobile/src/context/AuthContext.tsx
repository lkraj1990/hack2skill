import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

const ACCESS_TOKEN_KEY = 'tenderforge_access_token';
const REFRESH_TOKEN_KEY = 'tenderforge_refresh_token';
const USER_PROFILE_KEY = 'tenderforge_user_profile';

export interface MobileUser {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthContextValue {
  user: MobileUser | null;
  accessToken: string | null;
  loading: boolean;
  signIn: (email: string, password: string, apiBaseUrl?: string) => Promise<void>;
  register: (
    email: string,
    fullName: string,
    password: string,
    role: string,
    apiBaseUrl?: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
          SecureStore.getItemAsync(USER_PROFILE_KEY),
        ]);
        if (storedToken && storedUser) {
          setAccessToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistSession = async (data: {
    accessToken: string;
    refreshToken: string;
    user: MobileUser;
  }) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, data.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refreshToken),
      SecureStore.setItemAsync(USER_PROFILE_KEY, JSON.stringify(data.user)),
    ]);
    setAccessToken(data.accessToken);
    setUser(data.user);
  };

  const signIn = async (
    email: string,
    password: string,
    apiBaseUrl = 'https://api.tenderforge.enterprise'
  ) => {
    const res = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Authentication failed.');
    await persistSession(data);
  };

  const register = async (
    email: string,
    fullName: string,
    password: string,
    role: string,
    apiBaseUrl = 'https://api.tenderforge.enterprise'
  ) => {
    const res = await fetch(`${apiBaseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, password, role }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Registration failed.');
    await persistSession(data);
  };

  const signOut = async () => {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    if (refreshToken && accessToken) {
      await fetch('https://api.tenderforge.enterprise/api/v1/auth/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined);
    }
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_PROFILE_KEY),
    ]);
    setAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
