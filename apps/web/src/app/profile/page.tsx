'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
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
  'mt-1.5 w-full rounded-xl border border-line bg-mist px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/10';

export default function ProfilePage() {
  const { user, ready, logout, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [counts, setCounts] = useState({ bookings: 0, orders: 0, tickets: 0, unread: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (!ready || !userId || !user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const [u, b, o, t, n] = await Promise.allSettled([
          apiGet<ProfileUser>(`/users/${userId}`, true),
          apiGet<{ total?: number; items?: unknown[] }>('/bookings?limit=1', true),
          apiGet<{ total?: number; items?: unknown[] }>('/orders?limit=1', true),
          apiGet<{ total?: number; items?: unknown[] }>('/tickets?limit=1', true),
          apiGet<{ items?: { readAt: string | null }[] }>('/notifications', true),
        ]);
        if (cancelled) return;
        if (u.status === 'fulfilled') {
          setProfile(u.value);
          setName(u.value.name ?? '');
          setPhone(u.value.phone ?? '');
          setAvatarUrl(u.value.avatarUrl ?? '');
          const nextName = u.value.name || user.name;
          const nextAvatar = u.value.avatarUrl ?? null;
          if (nextName !== user.name || nextAvatar !== (user.avatarUrl ?? null)) {
            updateUser({ name: nextName, avatarUrl: nextAvatar });
          }
        } else {
          setFetchError('Showing locally saved account details.');
          setProfile({ id: user.id, email: user.email, name: user.name, roles: user.roles });
          setName(user.name);
        }
        setCounts({
          bookings: b.status === 'fulfilled' ? b.value.total ?? b.value.items?.length ?? 0 : 0,
          orders: o.status === 'fulfilled' ? o.value.total ?? o.value.items?.length ?? 0 : 0,
          tickets: t.status === 'fulfilled' ? t.value.total ?? t.value.items?.length ?? 0 : 0,
          unread:
            n.status === 'fulfilled'
              ? (n.value.items || []).filter((x) => !x.readAt).length
              : 0,
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Depend on primitive userId so updateUser never triggers a refetch loop.
  }, [ready, userId]);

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
      updateUser({
        name: updated.name ?? nameTrim,
        avatarUrl: (updated.avatarUrl ?? avatarTrim) || null,
      });

      try {
        const raw = localStorage.getItem('tc.user');
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string; [k: string]: unknown };
          localStorage.setItem(
            'tc.user',
            JSON.stringify({
              ...parsed,
              name: updated.name ?? nameTrim,
              avatarUrl: (updated.avatarUrl ?? avatarTrim) || null,
            }),
          );
        }
      } catch {
        /* ignore */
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
      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="skeleton h-48 w-full rounded-3xl" />
        <div className="mt-6 grid gap-6 xl:grid-cols-[0.85fr_1.45fr]">
          <div className="skeleton h-72 rounded-3xl" />
          <div className="skeleton h-72 rounded-3xl" />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Sign in required</h1>
        <p className="mt-2 text-sm text-muted">Log in to manage your account and preferences.</p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login?next=/profile"
            className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink"
          >
            Create account
          </Link>
        </div>
      </main>
    );
  }

  const isAdmin = user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN');
  const isPro = user.roles.includes('PROVIDER') || user.roles.includes('STAFF');
  const shown: ProfileUser = profile ?? {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: user.roles,
  };

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Premium Cover Hero Banner */}
      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
        <div className="relative h-28 bg-gradient-to-r from-brand via-brand-dark to-brand-deep sm:h-32">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-accent/25 blur-3xl"
          />
          <div className="absolute right-5 top-4 flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              {isAdmin ? 'Admin Account' : isPro ? 'Service Provider' : 'Verified Member'}
            </span>
          </div>
        </div>

        <div className="px-5 pb-6 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pt-4 sm:items-center">
            <div className="flex flex-wrap items-end gap-4">
              <div className="relative z-10 -mt-14 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-surface bg-brand text-2xl font-extrabold text-white shadow-raised sm:-mt-16 sm:h-28 sm:w-28">
                {avatarUrl.trim() && !avatarBroken ? (
                  <img
                    src={avatarUrl.trim()}
                    alt={shown.name}
                    className="h-full w-full object-cover"
                    onError={() => setAvatarBroken(true)}
                  />
                ) : (
                  initials(name || shown.name)
                )}
              </div>
              <div className="pt-1">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  {name || shown.name}
                </h1>
                <p className="text-sm text-muted">{shown.email}</p>
                <p className="mt-1 text-xs font-semibold text-ink-soft">
                  Member since {shown.createdAt ? formatDate(shown.createdAt) : 'NeedSpire Launch'}
                  {phone ? ` · ${phone}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              <Link
                href={isAdmin ? '/admin' : isPro ? '/provider' : '/dashboard'}
                className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                {isAdmin ? 'Open Admin' : isPro ? 'Open Provider Studio' : 'My Dashboard'}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-danger/35 bg-surface px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger/10"
              >
                Log out
              </button>
            </div>
          </div>

          {!isAdmin ? (
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line-soft pt-5 sm:grid-cols-4">
              <Link
                href="/dashboard?tab=bookings"
                className="rounded-2xl border border-line bg-mist px-4 py-3 transition hover:border-brand"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Bookings</p>
                <p className="mt-1 text-xl font-extrabold text-ink">{counts.bookings}</p>
              </Link>
              <Link
                href="/dashboard?tab=orders"
                className="rounded-2xl border border-line bg-mist px-4 py-3 transition hover:border-brand"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Orders</p>
                <p className="mt-1 text-xl font-extrabold text-ink">{counts.orders}</p>
              </Link>
              <Link
                href="/dashboard?tab=tickets"
                className="rounded-2xl border border-line bg-mist px-4 py-3 transition hover:border-brand"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Tickets</p>
                <p className="mt-1 text-xl font-extrabold text-ink">{counts.tickets}</p>
              </Link>
              <Link
                href="/dashboard?tab=notifications"
                className="rounded-2xl border border-line bg-mist px-4 py-3 transition hover:border-brand"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Unread Alerts</p>
                <p className="mt-1 text-xl font-extrabold text-ink">{counts.unread}</p>
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {fetchError ? (
        <p className="mt-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs font-semibold text-warning">
          {fetchError}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 grid gap-6 xl:grid-cols-[0.85fr_1.45fr]">
          <div className="skeleton h-64 rounded-3xl" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-[0.85fr_1.45fr]">
          {/* Left Column: Account Info, Theme & Security */}
          <div className="space-y-6">
            <section className="rounded-3xl border border-line bg-surface p-6 shadow-card">
              <h2 className="text-base font-extrabold text-ink">Appearance</h2>
              <p className="mt-1 text-xs text-muted">
                Choose how NeedSpire looks across your workspace.
              </p>
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-mist px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-ink">
                    {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                  </p>
                  <p className="text-xs text-muted">Saved automatically for next visit</p>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-dark"
                >
                  Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                </button>
              </div>
            </section>

            <section className="rounded-3xl border border-line bg-surface p-6 shadow-card">
              <h2 className="text-base font-extrabold text-ink">Account Security</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-2xl border border-line-soft bg-mist px-4 py-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">Email</p>
                    <p className="mt-0.5 break-all font-semibold text-ink">{shown.email}</p>
                  </div>
                  <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-extrabold text-success">
                    Verified
                  </span>
                </div>
                <div className="rounded-2xl border border-line-soft bg-mist px-4 py-3 text-xs leading-relaxed text-muted">
                  Need a password reset? Raise a ticket on{' '}
                  <Link href="/support" className="font-bold text-brand hover:underline">
                    Support
                  </Link>{' '}
                  and our team will help you securely.
                </div>
              </div>
            </section>

            {!isPro && !isAdmin ? (
              <section className="rounded-3xl border border-brand-line bg-brand-soft p-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand">
                  Earn with NeedSpire
                </p>
                <p className="mt-1 text-sm font-extrabold text-ink">
                  Offer your skills as a verified professional
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  Register your service category, manage bookings, and grow your local customer base.
                </p>
                <Link
                  href="/register?as=provider"
                  className="mt-4 inline-block rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
                >
                  Join as Service Provider
                </Link>
              </section>
            ) : null}
          </div>

          {/* Right Column: Personal Details Editor */}
          <section className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
            <div className="border-b border-line-soft pb-4">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Personal Information
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-ink">Edit Profile Details</h2>
              <p className="mt-1 text-xs text-muted">
                Keep your name, mobile number, and profile photo up to date for seamless bookings.
              </p>
            </div>

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                    Full Name
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={2}
                    maxLength={120}
                    required
                    className={cn(inputClass, fieldErrors.name && 'border-danger')}
                    placeholder="Your full name"
                  />
                  {fieldErrors.name ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {fieldErrors.name}
                    </span>
                  ) : null}
                </label>

                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                    Mobile Number
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={20}
                    className={cn(inputClass, fieldErrors.phone && 'border-danger')}
                    placeholder="e.g. 9876543210"
                  />
                  {fieldErrors.phone ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {fieldErrors.phone}
                    </span>
                  ) : null}
                </label>
              </div>

              <div className="rounded-2xl border border-line-soft bg-mist/60 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-base font-extrabold text-brand">
                    {avatarUrl.trim() && !avatarBroken ? (
                      <img
                        src={avatarUrl.trim()}
                        alt="Preview"
                        className="h-full w-full object-cover"
                        onError={() => setAvatarBroken(true)}
                      />
                    ) : (
                      initials(name || shown.name)
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted">
                        Profile Photo URL{' '}
                        <span className="font-normal normal-case">(optional)</span>
                      </span>
                      <div className="mt-1 flex gap-2">
                        <input
                          type="url"
                          value={avatarUrl}
                          onChange={(e) => {
                            setAvatarUrl(e.target.value);
                            setAvatarBroken(false);
                          }}
                          className={cn(
                            'w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand',
                            fieldErrors.avatarUrl && 'border-danger',
                          )}
                          placeholder="https://example.com/photo.jpg"
                        />
                        {avatarUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarUrl('');
                              setAvatarBroken(false);
                            }}
                            className="shrink-0 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-muted hover:text-danger"
                          >
                            Clear
                          </button>
                        ) : null}
                      </div>
                    </label>
                    {fieldErrors.avatarUrl ? (
                      <span className="mt-1 block text-xs font-semibold text-danger">
                        {fieldErrors.avatarUrl}
                      </span>
                    ) : (
                      <span className="mt-1 block text-[11px] text-muted">
                        Leave blank to use your initials badge.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {saveError ? (
                <p className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-semibold text-danger">
                  {saveError}
                </p>
              ) : null}
              {saved ? (
                <p
                  role="status"
                  className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-semibold text-success"
                >
                  Profile updated successfully.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line-soft pt-5">
                <Link
                  href="/dashboard"
                  className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-brand px-7 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
