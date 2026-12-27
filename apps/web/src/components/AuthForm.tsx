'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, type OtpProfile, type OtpRequestResult } from '@/lib/auth-context';
import { OtpScreen } from '@/components/OtpScreen';

type Props = {
  mode: 'login' | 'register';
  next?: string;
};

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';

function safeNext(next?: string): string {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
    return next;
  }
  return '/dashboard';
}

export function AuthForm({ mode, next }: Props) {
  const router = useRouter();
  const { login, requestOtp } = useAuth();
  const [method, setMethod] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState<OtpRequestResult | null>(null);

  const profile: OtpProfile = { name, password, phone };

  function finish() {
    router.push(safeNext(next));
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      finish();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function onRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await requestOtp(
        email,
        mode === 'register' ? 'register' : 'login',
        mode === 'register' ? profile : undefined,
      );
      setOtp(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the OTP');
    } finally {
      setLoading(false);
    }
  }

  // ---------------------------------------------------------------- OTP step
  if (otp) {
    return (
      <div className="mt-8">
        <OtpScreen
          email={email}
          purpose={mode === 'register' ? 'register' : 'login'}
          initial={otp}
          profile={mode === 'register' ? profile : undefined}
          title={mode === 'register' ? 'Verify your email' : 'Verify it’s you'}
          hint={
            mode === 'register'
              ? 'Enter the 6-digit code we emailed to'
              : 'Enter the 6-digit login code we emailed to'
          }
          onSuccess={finish}
          onBack={() => setOtp(null)}
        />
      </div>
    );
  }

  // ------------------------------------------------------- Login: OTP method
  if (mode === 'login' && method === 'otp') {
    return (
      <div className="mt-8">
        <MethodTabs method={method} setMethod={setMethod} />
        <form onSubmit={onRequestOtp} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Email</span>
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
          {error ? <p className="text-sm font-semibold text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
          >
            {loading ? 'Sending code…' : 'Send OTP'}
          </button>
          <p className="text-center text-xs leading-relaxed text-muted">
            We’ll email a 6-digit code that stays valid for{' '}
            <span className="font-bold text-ink-soft">60 seconds</span>.
          </p>
        </form>
      </div>
    );
  }

  // ------------------------------------------------------- Login: password / register form
  return (
    <div className="mt-8">
      {mode === 'login' ? <MethodTabs method={method} setMethod={setMethod} /> : null}
      <form
        onSubmit={mode === 'register' ? onRequestOtp : onPasswordSubmit}
        className="mt-5 space-y-4"
      >
        {mode === 'register' ? (
          <>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">Name</span>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT}
                placeholder="Your full name"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Phone <span className="normal-case text-muted">(optional)</span>
              </span>
              <input
                type="tel"
                minLength={8}
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={INPUT}
                placeholder="10-digit mobile number"
              />
            </label>
          </>
        ) : null}
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Email</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT}
            placeholder="you@example.com"
          />
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Password</span>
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
        {error ? <p className="text-sm font-semibold text-danger">{error}</p> : null}
        {mode === 'login' ? (
          <div className="flex justify-end">
            <Link
              href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
              className="text-xs font-bold text-brand transition hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {loading
            ? mode === 'register'
              ? 'Sending code…'
              : 'Please wait…'
            : mode === 'login'
              ? 'Log in'
              : 'Continue — send OTP'}
        </button>
        <p className="text-center text-xs leading-relaxed text-muted">
          {mode === 'register' ? (
            <>
              We’ll email a 6-digit code to confirm your address before creating the account.
            </>
          ) : (
            <Link href="/about" className="text-brand transition hover:underline">
              See how Totalcare works
            </Link>
          )}
        </p>
      </form>
    </div>
  );
}

function MethodTabs({
  method,
  setMethod,
}: {
  method: 'password' | 'otp';
  setMethod: (m: 'password' | 'otp') => void;
}) {
  const tabs: Array<{ key: 'password' | 'otp'; label: string }> = [
    { key: 'password', label: 'Password' },
    { key: 'otp', label: 'Email OTP' },
  ];
  return (
    <div
      role="tablist"
      aria-label="Login method"
      className="grid grid-cols-2 gap-1 rounded-full border border-line bg-mist p-1"
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          type="button"
          aria-selected={method === t.key}
          onClick={() => setMethod(t.key)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition ${
            method === t.key
              ? 'bg-surface text-brand shadow-card'
              : 'text-muted hover:text-ink-soft'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
