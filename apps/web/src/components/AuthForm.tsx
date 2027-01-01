'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, type AuthUser, type OtpProfile, type OtpRequestResult } from '@/lib/auth-context';
import { apiGet } from '@/lib/api-client';
import { OtpScreen } from '@/components/OtpScreen';

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
};

type Props = {
  mode: 'login' | 'register';
  next?: string;
  initialAccountType?: 'CUSTOMER' | 'PROVIDER';
  initialCategorySlug?: string;
};

const INPUT =
  'mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10 sm:py-2.5 sm:text-sm';

function safeNext(next?: string, user?: AuthUser): string {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
    return next;
  }
  if (user && (user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN'))) {
    return '/admin';
  }
  if (user && (user.roles.includes('PROVIDER') || user.roles.includes('STAFF'))) {
    return '/provider';
  }
  return '/dashboard';
}

export function AuthForm({
  mode,
  next,
  initialAccountType = 'CUSTOMER',
  initialCategorySlug,
}: Props) {
  const router = useRouter();
  const { login, requestOtp } = useAuth();
  const [method, setMethod] = useState<'password' | 'otp'>('password');
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'PROVIDER'>(initialAccountType);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [yearsExp, setYearsExp] = useState('2');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState<OtpRequestResult | null>(null);

  useEffect(() => {
    if (mode !== 'register') return;
    let cancelled = false;
    apiGet<{ items: CategoryOption[] }>('/services/categories')
      .then((res) => {
        if (cancelled) return;
        const mains = (res.items || []).filter((c) => !c.parentId);
        setCategories(mains);
        if (initialCategorySlug) {
          const hit = mains.find((c) => c.slug === initialCategorySlug);
          if (hit) setSelectedCategoryIds((prev) => (prev.includes(hit.id) ? prev : [...prev, hit.id]));
        }
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, initialCategorySlug]);

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const profile: OtpProfile = {
    name,
    password,
    phone,
    accountType,
    ...(accountType === 'PROVIDER'
      ? {
          categoryIds: selectedCategoryIds,
          yearsExp: Number.isFinite(Number(yearsExp)) ? Number(yearsExp) : 1,
          city: city.trim() || 'Mumbai',
          address: city.trim() || 'Mumbai',
        }
      : {}),
  };

  function finish(loggedUser?: AuthUser) {
    router.push(safeNext(next, loggedUser));
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      finish(loggedUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function onRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === 'register' && accountType === 'PROVIDER' && selectedCategoryIds.length === 0) {
      setError('Please select at least one service category you work in.');
      return;
    }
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
    <div className="mt-5">
      {mode === 'login' ? <MethodTabs method={method} setMethod={setMethod} /> : null}
      {mode === 'register' ? (
        <div
          role="tablist"
          aria-label="Account type"
          className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1"
        >
          {(['CUSTOMER', 'PROVIDER'] as const).map((roleKey) => (
            <button
              key={roleKey}
              type="button"
              role="tab"
              aria-selected={accountType === roleKey}
              onClick={() => {
                setAccountType(roleKey);
                setError(null);
              }}
              className={`min-h-[44px] rounded-full px-3 py-2 text-xs font-extrabold transition lg:min-h-0 ${
                accountType === roleKey
                  ? 'bg-brand text-white shadow-card'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {roleKey === 'CUSTOMER' ? 'Customer' : 'Service Provider'}
            </button>
          ))}
        </div>
      ) : null}
      <form
        onSubmit={mode === 'register' ? onRequestOtp : onPasswordSubmit}
        className="mt-4 space-y-3"
      >
        {mode === 'register' && accountType === 'PROVIDER' ? (
          <div className="space-y-2.5 rounded-2xl border border-brand-line bg-brand-soft/40 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand">
                Select your service categories *
              </span>
              <span className="text-[10px] font-bold text-muted">
                {selectedCategoryIds.length} selected
              </span>
            </div>
            <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
              {categories.length === 0 ? (
                <span className="text-xs text-muted">Loading categories…</span>
              ) : (
                categories.map((cat) => {
                  const selected = selectedCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                        selected
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {cat.name}
                    </button>
                  );
                })
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  City
                </span>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-brand"
                  placeholder="Mumbai"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Experience (yrs)
                </span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={yearsExp}
                  onChange={(e) => setYearsExp(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-brand"
                />
              </label>
            </div>
          </div>
        ) : null}
        {mode === 'register' ? (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Full name
              </span>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT}
                placeholder="Your name"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Phone <span className="normal-case font-normal">(optional)</span>
              </span>
              <input
                type="tel"
                minLength={8}
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={INPUT}
                placeholder="10-digit mobile"
              />
            </label>
          </div>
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
              See how NeedSpire works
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
          className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-bold transition lg:min-h-0 ${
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
