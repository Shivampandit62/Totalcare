'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SESSION_EXPIRED_EVENT } from '@/lib/api-client';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  roles: string[];
  organizationId?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
};

export type OtpPurpose = 'login' | 'register';

export type OtpRequestResult = {
  ok: true;
  message: string;
  expiresInSeconds: number;
  expiresAt: string;
  /** Dev only — present when no email provider is configured. */
  devCode?: string;
  delivery: 'sent' | 'dev';
};

export type OtpProfile = {
  name?: string;
  password?: string;
  phone?: string;
  accountType?: 'CUSTOMER' | 'PROVIDER';
  categoryIds?: string[];
  yearsExp?: number;
  city?: string;
  address?: string;
};

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string, name: string) => Promise<AuthUser>;
  requestOtp: (email: string, purpose: OtpPurpose, profile?: OtpProfile) => Promise<OtpRequestResult>;
  verifyOtp: (
    email: string,
    code: string,
    purpose: OtpPurpose,
    profile?: OtpProfile,
  ) => Promise<AuthUser>;
  logout: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
};

const AuthContext = createContext<AuthState | null>(null);

const USER_KEY = 'tc.user';
const TOKEN_KEY = 'tc.token';
const REFRESH_KEY = 'tc.refresh';

type ApiFailure = Error & { code?: string; retryInSeconds?: number };

async function postAuth<T>(path: string, body: unknown): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400/api';
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = data?.message;
    const msg = Array.isArray(raw) ? raw.join(', ') : raw || `Request failed (${res.status})`;
    const err: ApiFailure = new Error(msg);
    err.code = data?.code;
    err.retryInSeconds = data?.resendInSeconds;
    throw err;
  }
  return data as T;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const u = localStorage.getItem(USER_KEY);
      const t = localStorage.getItem(TOKEN_KEY);
      if (u && t) {
        setUser(JSON.parse(u));
        setAccessToken(t);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  // The API client dispatches this when a refresh attempt fails — drop the
  // in-memory session so protected UI unmounts immediately.
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setAccessToken(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const persist = useCallback((u: AuthUser, t: string, refresh?: string) => {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    localStorage.setItem(TOKEN_KEY, t);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    setUser(u);
    setAccessToken(t);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await postAuth<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        '/auth/login',
        { email, password },
      );
      persist(data.user, data.accessToken, data.refreshToken);
      return data.user;
    },
    [persist],
  );

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      const data = await postAuth<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        '/auth/register',
        { email, password, name },
      );
      persist(data.user, data.accessToken, data.refreshToken);
      return data.user;
    },
    [persist],
  );

  const requestOtp = useCallback(
    async (email: string, purpose: OtpPurpose, profile?: OtpProfile) => {
      return postAuth<OtpRequestResult>('/auth/otp/request', {
        email,
        purpose,
        ...(profile?.name ? { name: profile.name } : {}),
        ...(profile?.password ? { password: profile.password } : {}),
        ...(profile?.phone ? { phone: profile.phone } : {}),
      });
    },
    [],
  );

  const verifyOtp = useCallback(
    async (email: string, code: string, purpose: OtpPurpose, profile?: OtpProfile) => {
      const data = await postAuth<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        '/auth/otp/verify',
        {
          email,
          code,
          purpose,
          ...(profile?.name ? { name: profile.name } : {}),
          ...(profile?.password ? { password: profile.password } : {}),
          ...(profile?.phone ? { phone: profile.phone } : {}),
        },
      );
      persist(data.user, data.accessToken, data.refreshToken);
      return data.user;
    },
    [persist],
  );

  const logout = useCallback(() => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    // Best-effort server-side session revocation (never blocks local logout).
    if (refreshToken) {
      const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400/api';
      fetch(`${base}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined);
    }
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    setUser(null);
    setAccessToken(null);
  }, []);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const changed = (Object.keys(patch) as (keyof AuthUser)[]).some(
        (key) => prev[key] !== patch[key],
      );
      if (!changed) return prev;
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ user, accessToken, ready, login, register, requestOtp, verifyOtp, logout, updateUser }),
    [user, accessToken, ready, login, register, requestOtp, verifyOtp, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
