'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { apiPost, ApiError } from '@/lib/api-client';

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';

type ForgotResponse = {
  ok: boolean;
  message: string;
  devCode?: string;
  expiresInSeconds: number;
};

function Form() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefill = searchParams?.get('email') ?? '';

  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState(prefill);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (prefill) setEmail(prefill);
  }, [prefill]);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await apiPost<ForgotResponse>(
        '/auth/forgot-password',
        { email: email.trim() },
        false,
      );
      setDevCode(res.devCode ?? null);
      setMessage(res.message);
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const res = await apiPost<{ ok: boolean; message: string }>(
        '/auth/reset-password',
        { email: email.trim(), code: code.trim(), password },
        false,
      );
      setMessage(res.message);
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-card">
      <ol className="mb-5 flex items-center gap-2 text-xs font-bold">
        <li
          className={`flex-1 rounded-full px-3 py-2 text-center ${
            step === 'request' ? 'bg-brand text-white' : 'bg-cloud text-muted'
          }`}
        >
          1. Verify email
        </li>
        <li
          className={`flex-1 rounded-full px-3 py-2 text-center ${
            step === 'reset' ? 'bg-brand text-white' : 'bg-cloud text-muted'
          }`}
        >
          2. Enter code
        </li>
        <li
          className={`flex-1 rounded-full px-3 py-2 text-center ${
            step === 'done' ? 'bg-brand text-white' : 'bg-cloud text-muted'
          }`}
        >
          3. New password
        </li>
      </ol>

      {step === 'request' ? (
        <form onSubmit={requestCode} className="space-y-4">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Account email
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT}
              placeholder="you@example.com"
              autoFocus
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
          >
            {loading ? 'Sending code…' : 'Send reset code'}
          </button>
        </form>
      ) : null}

      {step === 'reset' ? (
        <form onSubmit={submitReset} className="space-y-4">
          <div className="rounded-xl border border-brand-line bg-brand-soft px-4 py-3">
            <p className="text-xs leading-relaxed text-ink-soft">{message}</p>
            {devCode ? (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand">
                  Your code
                </span>
                <button
                  type="button"
                  onClick={() => setCode(devCode)}
                  className="rounded-lg bg-surface px-3 py-1.5 font-mono text-lg font-extrabold tracking-[0.3em] text-brand shadow-card transition hover:bg-white"
                >
                  {devCode}
                </button>
                <span className="text-[11px] text-muted">(click to fill)</span>
              </div>
            ) : null}
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Email delivery is not configured in this environment, so the code is shown here
              instead of being mailed.
            </p>
          </div>

          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              6-digit code
            </span>
            <input
              required
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${INPUT} text-center font-mono text-lg tracking-[0.35em]`}
              placeholder="000000"
              autoFocus
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              New password
            </span>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT}
              placeholder="Min 8 characters"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Confirm new password
            </span>
            <input
              required
              type="password"
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={INPUT}
              placeholder="Repeat the password"
            />
          </label>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setStep('request');
                setError(null);
                setCode('');
                setPassword('');
                setConfirm('');
              }}
              className="rounded-full border border-line px-5 py-3 text-sm font-bold text-ink transition hover:bg-cloud"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="flex-1 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {loading ? 'Updating…' : 'Reset password'}
            </button>
          </div>
        </form>
      ) : null}

      {step === 'done' ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              className="h-7 w-7 text-success"
            >
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="text-sm font-semibold text-ink">{message}</p>
          <p className="text-xs text-muted">
            All existing sessions for this account were signed out for safety.
          </p>
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Go to login
          </button>
          <Link href="/" className="block text-xs text-muted hover:text-brand">
            Back to home
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function ForgotPasswordForm() {
  return (
    <Suspense fallback={null}>
      <Form />
    </Suspense>
  );
}
