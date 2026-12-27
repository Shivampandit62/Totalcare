'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDate, initials } from '@/lib/format';

type ProfileUser = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  roles: string[];
  createdAt?: string;
};

type FieldErrors = { name?: string; phone?: string; avatarUrl?: string };

const inputClass =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand';

export default function ProfilePage() {
  const { user, ready, logout } = useAuth();

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const u = await apiGet<ProfileUser>(`/users/${user.id}`, true);
        if (cancelled) return;
        setProfile(u);
        setName(u.name ?? '');
        setPhone(u.phone ?? '');
        setAvatarUrl(u.avatarUrl ?? '');
      } catch (err) {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : 'Failed to load profile');
          setProfile({
            id: user.id,
            email: user.email,
            name: user.name,
            roles: user.roles,
          });
          setName(user.name);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    const errors: FieldErrors = {};
    const nameTrim = name.trim();
    const phoneTrim = phone.trim();
    const avatarTrim = avatarUrl.trim();

    if (nameTrim.length < 2 || nameTrim.length > 120) {
      errors.name = 'Name must be between 2 and 120 characters.';
    }
    if (phoneTrim && (phoneTrim.length < 8 || phoneTrim.length > 20)) {
      errors.phone = 'Phone must be between 8 and 20 characters.';
    }
    if (avatarTrim && !/^https?:\/\/\S+$/i.test(avatarTrim)) {
      errors.avatarUrl = 'Enter a valid URL starting with http:// or https://';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const body: { name: string; phone?: string; avatarUrl: string } = {
        name: nameTrim,
        avatarUrl: avatarTrim,
      };
      if (phoneTrim) body.phone = phoneTrim;
      const updated = await apiPatch<ProfileUser>(`/users/${user.id}`, body, true);
      setProfile((prev) => ({ ...(prev ?? updated), ...updated }));
      setName(updated.name ?? nameTrim);
      setPhone(updated.phone ?? phoneTrim);
      setAvatarUrl(updated.avatarUrl ?? avatarTrim);
      setSaved(true);

      try {
        const raw = localStorage.getItem('tc.user');
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string; [k: string]: unknown };
          localStorage.setItem('tc.user', JSON.stringify({ ...parsed, name: updated.name }));
          if (parsed.name !== updated.name) {
            setRefreshing(true);
            window.setTimeout(() => window.location.reload(), 1200);
          }
        }
      } catch {
        /* localStorage unavailable — nothing to persist */
      }
    } catch (err) {
      setSaveError(
        err instanceof ApiError || err instanceof Error ? err.message : 'Failed to save profile',
      );
    } finally {
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="skeleton h-8 w-44 rounded" />
        <div className="skeleton mt-6 h-64 w-full rounded-2xl" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Sign in required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Log in to view and edit your profile, saved details and account links.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?next=/profile"
            className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Create account
          </Link>
        </div>
      </main>
    );
  }

  const isAdmin =
    user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN');
  const isPro = user.roles.includes('PROVIDER') || user.roles.includes('STAFF');
  const shown: ProfileUser = profile ?? {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: user.roles,
  };
  const phoneCleared = phone.trim() === '' && !!shown.phone;

  const quickLinks: { href: string; label: string; desc: string }[] = [
    { href: '/dashboard?tab=bookings', label: 'Bookings', desc: 'Upcoming and past bookings' },
    { href: '/offers', label: 'Offers & coupons', desc: 'Active deals for your next booking' },
    {
      href: '/dashboard?tab=notifications',
      label: 'Notifications',
      desc: 'Updates about your bookings',
    },
    { href: '/support', label: 'Support', desc: 'Raise or track a ticket' },
    ...(isAdmin
      ? [{ href: '/admin', label: 'Admin panel', desc: 'Manage the marketplace' }]
      : []),
    ...(isPro
      ? [
          {
            href: '/provider',
            label: 'Professional dashboard',
            desc: 'Jobs, quotes and earnings',
          },
        ]
      : []),
  ];

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Your account</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Profile</h1>
      <p className="mt-2 text-sm text-muted">
        Manage your personal details. Email and roles are set by the platform.
      </p>

      {loading ? (
        <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading profile">
          <div className="skeleton h-52 w-full rounded-2xl" />
          <div className="skeleton h-32 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          {fetchError ? (
            <p className="mt-4 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-sm font-semibold text-warning">
              Could not refresh your profile from the server ({fetchError}). Showing your saved
              details.
            </p>
          ) : null}

          <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-lg font-extrabold text-brand">
                {avatarUrl.trim() && !avatarBroken ? (
                  <img
                    src={avatarUrl.trim()}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setAvatarBroken(true)}
                  />
                ) : (
                  initials(shown.name || user.name)
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold text-ink">{shown.name}</p>
                <p className="truncate text-sm text-muted">{shown.email}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(shown.roles.length ? shown.roles : user.roles).map((role) => (
                    <span
                      key={role}
                      className="rounded-full border border-line bg-cloud px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-soft"
                    >
                      {role.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 border-t border-line-soft pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">Email</dt>
                <dd className="mt-1 break-all text-sm font-semibold text-ink">{shown.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-muted">
                  Member since
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {shown.createdAt ? formatDate(shown.createdAt) : '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-base font-extrabold text-ink">Edit details</h2>
            <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wide text-muted">Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                  className={cn(inputClass, fieldErrors.name && 'border-danger')}
                  placeholder="Your full name"
                  aria-invalid={!!fieldErrors.name}
                />
                {fieldErrors.name ? (
                  <span className="mt-1 block text-xs font-semibold text-danger">
                    {fieldErrors.name}
                  </span>
                ) : null}
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wide text-muted">
                  Phone <span className="font-normal normal-case text-muted/80">(optional)</span>
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  className={cn(inputClass, fieldErrors.phone && 'border-danger')}
                  placeholder="e.g. 9876543210"
                  aria-invalid={!!fieldErrors.phone}
                />
                {fieldErrors.phone ? (
                  <span className="mt-1 block text-xs font-semibold text-danger">
                    {fieldErrors.phone}
                  </span>
                ) : (
                  <span className="mt-1 block text-xs text-muted">
                    8–20 characters.{' '}
                    {phoneCleared
                      ? 'Clearing is not supported — leaving it blank keeps your current number.'
                      : 'Leave blank to keep it unchanged.'}
                  </span>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wide text-muted">
                  Avatar URL <span className="font-normal normal-case text-muted/80">(optional)</span>
                </span>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => {
                    setAvatarUrl(e.target.value);
                    setAvatarBroken(false);
                  }}
                  className={cn(inputClass, fieldErrors.avatarUrl && 'border-danger')}
                  placeholder="https://example.com/photo.jpg"
                  aria-invalid={!!fieldErrors.avatarUrl}
                />
                {fieldErrors.avatarUrl ? (
                  <span className="mt-1 block text-xs font-semibold text-danger">
                    {fieldErrors.avatarUrl}
                  </span>
                ) : (
                  <span className="mt-1 block text-xs text-muted">
                    Leave blank to use your initials.
                  </span>
                )}
              </label>

              {saveError ? (
                <p className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-sm font-semibold text-danger">
                  {saveError}
                </p>
              ) : null}
              {saved ? (
                <p
                  role="status"
                  className="rounded-xl border border-success/25 bg-success/10 px-3.5 py-2.5 text-sm font-semibold text-success"
                >
                  {refreshing ? 'Profile saved — refreshing…' : 'Profile saved successfully.'}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
                <Link
                  href="/dashboard"
                  className="rounded-full border border-line px-6 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
                >
                  Back to dashboard
                </Link>
              </div>
            </form>
          </section>

          <section className="mt-6">
            <h2 className="text-base font-extrabold text-ink">Quick links</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {quickLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-brand"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-ink group-hover:text-brand">
                      {l.label}
                    </span>
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand"
                      aria-hidden
                    >
                      <path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="mt-1 block text-xs text-muted">{l.desc}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-line bg-mist p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-ink">Password & access</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Changing your password is not supported by the API yet. If you need to reset it,
              raise a ticket on{' '}
              <Link href="/support" className="font-semibold text-brand hover:underline">
                Support
              </Link>{' '}
              and our team will help you securely.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-danger/40 bg-surface px-5 py-2.5 text-sm font-bold text-danger transition hover:bg-danger/5"
              >
                Log out
              </button>
              <Link
                href="/dashboard"
                className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                My bookings
              </Link>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
