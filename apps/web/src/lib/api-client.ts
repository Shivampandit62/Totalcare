export class ApiError extends Error {
  status: number;
  /** Machine-readable code from the API (e.g. OTP_EXPIRED, OTP_INVALID). */
  code?: string;
  /** Seconds until the client may retry (present on OTP_ACTIVE / OTP_RATE_LIMIT). */
  retryInSeconds?: number;
  constructor(status: number, message: string, code?: string, retryInSeconds?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryInSeconds = retryInSeconds;
  }
}

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400/api';

const TOKEN_KEY = 'tc.token';
const REFRESH_KEY = 'tc.refresh';
const USER_KEY = 'tc.user';

/** Broadcast so the auth context can drop its in-memory user immediately. */
export const SESSION_EXPIRED_EVENT = 'tc:session-expired';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
}

/** Exchanges the stored refresh token for a fresh pair (server rotates it). */
async function tryRefresh(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  let refreshToken: string | null = null;
  try {
    refreshToken = localStorage.getItem(REFRESH_KEY);
  } catch {
    return false;
  }
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      accessToken?: string;
      refreshToken?: string;
      user?: unknown;
    };
    if (!data?.accessToken) return false;
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    if (data.refreshToken) localStorage.setItem(REFRESH_KEY, data.refreshToken);
    if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    return true;
  } catch {
    return false;
  }
}

async function attempt<T>(
  path: string,
  options: RequestInit,
  auth: boolean,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  let body: unknown = null;
  const text = await res.text().catch(() => '');
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { message: text };
  }
  if (!res.ok) {
    const err = body as {
      message?: string | string[];
      code?: string;
      resendInSeconds?: number;
    };
    const raw = err?.message;
    const msg = Array.isArray(raw) ? raw.join(', ') : raw || `Request failed (${res.status})`;
    throw new ApiError(res.status, msg, err?.code, err?.resendInSeconds);
  }
  return body as T;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  try {
    return await attempt<T>(path, options, auth);
  } catch (err) {
    const isAuthCall = path.startsWith('/auth/');
    const canRetry =
      err instanceof ApiError &&
      err.status === 401 &&
      auth &&
      !isAuthCall &&
      typeof window !== 'undefined';

    if (canRetry && (await tryRefresh())) {
      // One retry only — if it fails again the session is truly dead.
      return await attempt<T>(path, options, auth);
    }
    if (canRetry) clearSession();
    throw err;
  }
}

export function apiGet<T>(path: string, auth = false): Promise<T> {
  return apiFetch<T>(path, {}, auth);
}

export function apiPost<T>(path: string, body: unknown, auth = true): Promise<T> {
  return apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) }, auth);
}

export function apiPatch<T>(path: string, body: unknown, auth = true): Promise<T> {
  return apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, auth);
}
