'use client';

import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDuration, money } from '@/lib/format';

type Tab = 'bookings' | 'services' | 'overview';
const TAB_KEYS: Tab[] = ['bookings', 'services', 'overview'];

const PRO_ROLES = ['PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN'];

type Booking = {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  address: string;
  quotedTotal: string | number;
  quantity?: number;
  customer?: { id: string; name: string; email: string } | null;
  service?: { id: string; title: string; slug: string } | null;
  payment?: { id: string; status: string; amount: string | number } | null;
};

type ProviderService = {
  id: string;
  title: string;
  slug: string;
  description: string;
  basePrice: string | number;
  priceUnit: string;
  durationMinutes: number | null;
  isActive: boolean;
  isFeatured: boolean;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
  providerProfile?: {
    id?: string;
    displayName?: string;
    user?: { name: string; avatarUrl?: string | null } | null;
  } | null;
};

type ServiceCategory = { id: string; name: string; slug: string };

type Paged<T> = { items: T[]; total?: number; page?: number; limit?: number; totalPages?: number };

type FilterKey = 'ALL' | 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

const STATUS_ORDER = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REFUNDED'];

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'border-warning/25 bg-warning/10 text-warning',
  REQUESTED: 'border-warning/25 bg-warning/10 text-warning',
  CONFIRMED: 'border-brand-line bg-brand-soft text-brand',
  IN_PROGRESS: 'border-brand-line bg-brand-soft text-brand',
  COMPLETED: 'border-success/25 bg-success/10 text-success',
  ACTIVE: 'border-success/25 bg-success/10 text-success',
  CANCELLED: 'border-danger/25 bg-danger/10 text-danger',
  REFUNDED: 'border-danger/25 bg-danger/10 text-danger',
  INACTIVE: 'border-line bg-cloud text-ink-soft',
};

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';

const LABEL = 'text-xs font-bold uppercase tracking-wider text-muted';

function errText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide',
        STATUS_STYLE[status] ?? 'border-line bg-cloud text-ink-soft',
      )}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-line bg-surface p-5">
          <div className="skeleton h-4 w-1/3 rounded" />
          <div className="skeleton mt-3 h-3 w-1/2 rounded" />
          <div className="skeleton mt-2 h-3 w-2/5 rounded" />
        </div>
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-6 rounded-2xl border border-danger/25 bg-danger/5 p-6 text-center">
      <p className="text-sm font-extrabold text-danger">Could not load this section</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
      >
        Try again
      </button>
    </div>
  );
}

function EmptyState({
  title,
  body,
  href,
  cta,
}: {
  title: string;
  body: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-line bg-mist px-6 py-14 text-center">
      <p className="text-base font-extrabold text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">{body}</p>
      <Link
        href={href}
        className="mt-5 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
      >
        {cta}
      </Link>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1.5 truncate text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
        {value}
      </p>
      {hint ? <p className="mt-0.5 truncate text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

function PageSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton mt-3 h-8 w-56 rounded" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-24 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-11 w-full rounded-xl" />
      <ListSkeleton />
    </main>
  );
}

export default function ProviderPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProviderView />
    </Suspense>
  );
}

function ProviderView() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: Tab = TAB_KEYS.includes(rawTab as Tab) ? (rawTab as Tab) : 'bookings';

  const authorized = !!user && user.roles.some((r) => PRO_ROLES.includes(r));

  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [ownIds, setOwnIds] = useState<Set<string>>(() => new Set());

  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [actingId, setActingId] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<string | null>(null);

  const [serviceBusy, setServiceBusy] = useState<string | null>(null);
  const [serviceMsg, setServiceMsg] = useState<Record<string, { tone: 'ok' | 'err'; text: string }>>(
    {},
  );

  const [form, setForm] = useState({
    title: '',
    description: '',
    basePrice: '',
    categoryId: '',
    durationMinutes: '',
    isFeatured: false,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadBookings = useCallback(async () => {
    setBookingsError(null);
    try {
      const res = await apiGet<Paged<Booking>>('/bookings?limit=50', true);
      setBookings(res.items || []);
      setBookingsTotal(res.total ?? res.items?.length ?? 0);
    } catch (err) {
      setBookingsError(errText(err, 'Failed to load bookings'));
    }
  }, []);

  const loadServices = useCallback(async () => {
    setServicesError(null);
    try {
      const [s, c] = await Promise.all([
        apiGet<Paged<ProviderService>>('/services?limit=100'),
        apiGet<{ items: ServiceCategory[] }>('/services/categories'),
      ]);
      setServices(s.items || []);
      setCategories(c.items || []);
    } catch (err) {
      setServicesError(errText(err, 'Failed to load services'));
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadBookings(), loadServices()]);
    setLoading(false);
  }, [loadBookings, loadServices]);

  useEffect(() => {
    if (!ready) return;
    if (!user || !authorized) {
      setLoading(false);
      return;
    }
    void loadAll();
  }, [ready, user, authorized, loadAll]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);

  const nameKey = (user?.name || '').trim().toLowerCase();

  const detectedOwn = useMemo(
    () =>
      services.filter(
        (s) => (s.providerProfile?.user?.name || '').trim().toLowerCase() === nameKey && !!nameKey,
      ),
    [services, nameKey],
  );

  const ownershipVerified = detectedOwn.length > 0 || ownIds.size > 0;

  const visibleServices = useMemo(() => {
    if (!ownershipVerified) return services;
    const ids = new Set([...detectedOwn.map((s) => s.id), ...ownIds]);
    return services.filter((s) => ids.has(s.id));
  }, [services, ownershipVerified, detectedOwn, ownIds]);

  const incomingCount = bookingsTotal;
  const pendingActions = bookings.filter(
    (b) => b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS',
  ).length;
  const earnings = bookings
    .filter((b) => b.status === 'COMPLETED')
    .reduce((sum, b) => sum + (Number(b.quotedTotal) || 0), 0);
  const activeServices = visibleServices.filter((s) => s.isActive !== false).length;

  const filteredBookings =
    filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  function selectTab(key: Tab) {
    router.replace(`/provider?tab=${key}`, { scroll: false });
  }

  async function transition(booking: Booking, status: string) {
    setActingId(booking.id);
    setRowErrors((prev) => ({ ...prev, [booking.id]: '' }));
    try {
      await apiPatch(`/bookings/${booking.id}/status`, { status }, true);
      await loadBookings();
    } catch (err) {
      setRowErrors((prev) => ({ ...prev, [booking.id]: errText(err, 'Update failed') }));
    } finally {
      setActingId(null);
    }
  }

  function validateForm(): Record<string, string> {
    const errs: Record<string, string> = {};
    const title = form.title.trim();
    const description = form.description.trim();
    const price = form.basePrice.trim();
    const duration = form.durationMinutes.trim();

    if (title.length < 3) errs.title = 'Title must be at least 3 characters.';
    else if (title.length > 200) errs.title = 'Title must be 200 characters or fewer.';

    if (description.length < 10) errs.description = 'Description must be at least 10 characters.';
    else if (description.length > 5000) errs.description = 'Description is too long.';

    if (!price) errs.basePrice = 'Base price is required.';
    else if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) <= 0)
      errs.basePrice = 'Enter a price greater than 0 (numbers only).';

    if (duration) {
      const n = Number(duration);
      if (!Number.isInteger(n) || n < 1) errs.durationMinutes = 'Duration must be whole minutes.';
    }

    return errs;
  }

  async function submitService(e: FormEvent) {
    e.preventDefault();
    const errs = validateForm();
    setFormErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length > 0) return;

    setCreating(true);
    try {
      const created = await apiPost<ProviderService>(
        '/services',
        {
          title: form.title.trim(),
          description: form.description.trim(),
          basePrice: form.basePrice.trim(),
          ...(form.categoryId ? { categoryId: form.categoryId } : {}),
          ...(form.durationMinutes
            ? { durationMinutes: Number(form.durationMinutes) }
            : {}),
          isFeatured: form.isFeatured,
        },
        true,
      );
      setServices((prev) => [created, ...prev.filter((s) => s.id !== created.id)]);
      setOwnIds((prev) => new Set(prev).add(created.id));
      setForm({
        title: '',
        description: '',
        basePrice: '',
        categoryId: '',
        durationMinutes: '',
        isFeatured: false,
      });
      setFormErrors({});
      setFlash(`"${created.title}" is live and bookable.`);
    } catch (err) {
      setFormError(errText(err, 'Could not create the service'));
    } finally {
      setCreating(false);
    }
  }

  async function patchService(
    service: ProviderService,
    patch: { isActive?: boolean; isFeatured?: boolean },
    okText: string,
  ) {
    setServiceBusy(service.id);
    setServiceMsg((prev) => ({ ...prev, [service.id]: { tone: 'ok', text: '' } }));
    try {
      const updated = await apiPatch<ProviderService>(`/services/${service.id}`, patch, true);
      setServices((prev) =>
        prev.map((s) =>
          s.id === updated.id
            ? { ...s, ...updated, category: updated.category ?? s.category }
            : s,
        ),
      );
      setServiceMsg((prev) => ({ ...prev, [service.id]: { tone: 'ok', text: okText } }));
    } catch (err) {
      setServiceMsg((prev) => ({
        ...prev,
        [service.id]: { tone: 'err', text: errText(err, 'Update failed') },
      }));
    } finally {
      setServiceBusy(null);
    }
  }

  if (!ready) return <PageSkeleton />;

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-lg font-extrabold text-brand">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-7 w-7"
            aria-hidden
          >
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7" strokeLinecap="round" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Sign in required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Log in to manage your bookings, services and earnings.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?next=/provider"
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

  if (!authorized) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-lg font-extrabold text-brand">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-7 w-7"
            aria-hidden
          >
            <path d="M4 20V9l8-5 8 5v11" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 20v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Professional access required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Your account doesn&apos;t have a professional role yet. Register as a professional to
          publish services, take bookings and track earnings.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/become-a-professional"
            className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Become a Professional
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'bookings', label: 'Bookings', count: bookings.length },
    { key: 'services', label: 'Services', count: visibleServices.length },
    { key: 'overview', label: 'Overview' },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
            Professional dashboard
          </p>
          <h1 className="mt-2 truncate text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {user.name}
          </h1>
          <p className="mt-1 truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/support"
            className="rounded-full border border-line px-4 py-2 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Get help
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            My dashboard
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Incoming bookings"
          value={loading ? '—' : String(incomingCount)}
          hint={loading ? 'Loading' : `${bookings.length} most recent`}
        />
        <StatCard
          label="Pending actions"
          value={loading ? '—' : String(pendingActions)}
          hint="Confirm, start or complete"
        />
        <StatCard label="Earnings" value={loading ? '—' : money(earnings)} hint="Completed bookings" />
        <StatCard
          label="Active services"
          value={loading ? '—' : String(activeServices)}
          hint={ownershipVerified ? 'On your profile' : 'Catalogue wide'}
        />
      </div>

      <div className="mt-6 border-b border-line">
        <div className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => selectTab(t.key)}
              aria-current={tab === t.key ? 'page' : undefined}
              className={cn(
                'relative whitespace-nowrap px-4 py-3 text-sm font-bold transition',
                tab === t.key ? 'text-brand' : 'text-muted hover:text-ink',
              )}
            >
              {t.label}
              {typeof t.count === 'number' && t.count > 0 ? (
                <span
                  className={cn(
                    'ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold',
                    tab === t.key ? 'bg-brand text-white' : 'bg-cloud text-muted',
                  )}
                >
                  {t.count}
                </span>
              ) : null}
              {tab === t.key ? (
                <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-brand" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {flash ? (
        <div className="mt-6 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-bold text-success">
          {flash}
        </div>
      ) : null}

      {loading ? <ListSkeleton /> : null}

      {!loading && tab === 'bookings' ? (
        bookingsError ? (
          <ErrorState message={bookingsError} onRetry={() => void loadAll()} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            body="Bookings for your services will show up here with the customer, slot and status."
            href="/services"
            cta="View services"
          />
        ) : (
          <div className="mt-6">
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    'whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition',
                    filter === f.key
                      ? 'border-brand bg-brand text-white shadow-card'
                      : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
                  )}
                >
                  {f.label}
                  <span className="ml-1.5 opacity-70">
                    {f.key === 'ALL'
                      ? bookings.length
                      : bookings.filter((b) => b.status === f.key).length}
                  </span>
                </button>
              ))}
            </div>

            {filteredBookings.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-line bg-mist px-6 py-12 text-center">
                <p className="text-sm font-extrabold text-ink">Nothing in this filter</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                  No bookings with the selected status right now.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {filteredBookings.map((b) => (
                  <article
                    key={b.id}
                    className="rounded-2xl border border-line bg-surface p-5 shadow-card"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-ink">
                          {b.customer?.name || 'Customer'}
                        </p>
                        <p className="mt-0.5 truncate text-sm font-semibold text-ink-soft">
                          {b.service?.title || 'Service booking'}
                        </p>
                        <p className="mt-1.5 text-sm text-muted">
                          {formatDateTime(b.slotStart)}
                          {b.slotEnd ? ` – ${formatDateTime(b.slotEnd)}` : ''}
                        </p>
                        <p className="mt-1 break-words text-sm text-muted">{b.address}</p>
                        {b.quantity && b.quantity > 1 ? (
                          <p className="mt-1 text-xs font-bold text-ink-soft">Qty × {b.quantity}</p>
                        ) : null}
                      </div>
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <StatusPill status={b.status} />
                        <p className="text-base font-extrabold text-ink">
                          {money(Number(b.quotedTotal) || 0)}
                        </p>
                      </div>
                    </div>

                    {(b.status === 'PENDING' ||
                      b.status === 'CONFIRMED' ||
                      b.status === 'IN_PROGRESS') && (
                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-soft pt-3">
                        {b.status === 'PENDING' ? (
                          <button
                            type="button"
                            disabled={actingId !== null}
                            onClick={() => void transition(b, 'CONFIRMED')}
                            className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                          >
                            {actingId === b.id ? 'Working…' : 'Confirm'}
                          </button>
                        ) : null}
                        {b.status === 'CONFIRMED' ? (
                          <button
                            type="button"
                            disabled={actingId !== null}
                            onClick={() => void transition(b, 'IN_PROGRESS')}
                            className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                          >
                            {actingId === b.id ? 'Working…' : 'Start'}
                          </button>
                        ) : null}
                        {b.status === 'IN_PROGRESS' ? (
                          <button
                            type="button"
                            disabled={actingId !== null}
                            onClick={() => void transition(b, 'COMPLETED')}
                            className="rounded-full bg-success px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
                          >
                            {actingId === b.id ? 'Working…' : 'Complete'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={actingId !== null}
                          onClick={() => void transition(b, 'CANCELLED')}
                          className="rounded-full border border-line px-4 py-2 text-xs font-bold text-danger transition hover:border-danger hover:bg-danger/5 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {rowErrors[b.id] ? (
                      <p className="mt-3 rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-xs font-bold text-danger">
                        {rowErrors[b.id]}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </div>
        )
      ) : null}

      {!loading && tab === 'services' ? (
        servicesError ? (
          <ErrorState message={servicesError} onRetry={() => void loadAll()} />
        ) : (
          <div className="mt-6 space-y-6">
            <form
              onSubmit={(e) => void submitService(e)}
              className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand">
                    Create service
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    New services are published to the catalogue straight away.
                  </p>
                </div>
              </div>

              {formError ? (
                <p className="mt-4 rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-sm font-semibold text-danger">
                  {formError}
                </p>
              ) : null}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className={LABEL}>Title</span>
                  <input
                    className={INPUT}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Deep cleaning — 2 BHK"
                    maxLength={200}
                  />
                  {formErrors.title ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {formErrors.title}
                    </span>
                  ) : null}
                </label>

                <label className="block sm:col-span-2">
                  <span className={LABEL}>Description</span>
                  <textarea
                    className={INPUT}
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="What's included, what the customer should expect…"
                    maxLength={5000}
                  />
                  {formErrors.description ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {formErrors.description}
                    </span>
                  ) : null}
                </label>

                <label className="block">
                  <span className={LABEL}>Base price (₹)</span>
                  <input
                    className={INPUT}
                    inputMode="decimal"
                    value={form.basePrice}
                    onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
                    placeholder="1499"
                  />
                  {formErrors.basePrice ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {formErrors.basePrice}
                    </span>
                  ) : null}
                </label>

                <label className="block">
                  <span className={LABEL}>Category</span>
                  <select
                    className={INPUT}
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  >
                    <option value="">No category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={LABEL}>Duration (minutes)</span>
                  <input
                    className={INPUT}
                    inputMode="numeric"
                    value={form.durationMinutes}
                    onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                    placeholder="90"
                  />
                  {formErrors.durationMinutes ? (
                    <span className="mt-1 block text-xs font-semibold text-danger">
                      {formErrors.durationMinutes}
                    </span>
                  ) : null}
                </label>

                <label className="flex items-center gap-3 self-end pb-2.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                  />
                  <span className="text-sm font-bold text-ink">Feature this service</span>
                </label>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {creating ? 'Creating…' : 'Create service'}
                </button>
              </div>
            </form>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-ink">Your services</h2>
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  {visibleServices.length} shown
                </span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {ownershipVerified
                  ? 'Showing services linked to your provider profile. Deactivated services stay hidden from the public catalogue and may drop off this list after a refresh.'
                  : "We couldn't confirm which services belong to your provider profile, so this shows every active service. Only services on your profile can be edited — other rows will return an error."}
              </p>

              {visibleServices.length === 0 ? (
                <EmptyState
                  title="No services yet"
                  body="Create your first service above to start receiving bookings."
                  href="/become-a-professional"
                  cta="Professional guide"
                />
              ) : (
                <div className="mt-4 space-y-3">
                  {visibleServices.map((s) => {
                    const msg = serviceMsg[s.id];
                    return (
                      <article
                        key={s.id}
                        className="rounded-2xl border border-line bg-surface p-5 shadow-card"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-base font-extrabold text-ink">{s.title}</p>
                              {s.isFeatured ? (
                                <span className="rounded-full border border-brand-line bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-brand">
                                  Featured
                                </span>
                              ) : null}
                            </div>
                            {s.category ? (
                              <p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">
                                {s.category.name}
                              </p>
                            ) : null}
                            <p className="mt-1.5 line-clamp-2 text-sm text-muted">{s.description}</p>
                            <p className="mt-1.5 text-xs font-semibold text-ink-soft">
                              {money(Number(s.basePrice) || 0)}
                              {s.durationMinutes ? ` · ${formatDuration(s.durationMinutes)}` : ''}
                            </p>
                          </div>
                          <StatusPill status={s.isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-soft pt-3">
                          <button
                            type="button"
                            disabled={serviceBusy !== null}
                            onClick={() =>
                              void patchService(
                                s,
                                { isActive: !s.isActive },
                                s.isActive ? 'Deactivated' : 'Activated',
                              )
                            }
                            className={cn(
                              'rounded-full border px-4 py-2 text-xs font-bold transition disabled:opacity-60',
                              s.isActive
                                ? 'border-line text-danger hover:border-danger hover:bg-danger/5'
                                : 'border-success/40 text-success hover:bg-success/10',
                            )}
                          >
                            {serviceBusy === s.id
                              ? 'Working…'
                              : s.isActive
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                          <button
                            type="button"
                            disabled={serviceBusy !== null}
                            onClick={() =>
                              void patchService(
                                s,
                                { isFeatured: !s.isFeatured },
                                s.isFeatured ? 'Removed from featured' : 'Marked as featured',
                              )
                            }
                            className="rounded-full border border-line px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand disabled:opacity-60"
                          >
                            {serviceBusy === s.id
                              ? 'Working…'
                              : s.isFeatured
                                ? 'Unfeature'
                                : 'Feature'}
                          </button>
                        </div>

                        {msg && msg.text ? (
                          <p
                            className={cn(
                              'mt-3 rounded-xl border px-3 py-2 text-xs font-bold',
                              msg.tone === 'err'
                                ? 'border-danger/25 bg-danger/5 text-danger'
                                : 'border-success/30 bg-success/10 text-success',
                            )}
                          >
                            {msg.text}
                          </p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      ) : null}

      {!loading && tab === 'overview' ? (
        bookingsError ? (
          <ErrorState message={bookingsError} onRetry={() => void loadAll()} />
        ) : (
          <div className="mt-6 space-y-6">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
              <h2 className="text-lg font-extrabold text-ink">Bookings by status</h2>
              <p className="mt-1 text-sm text-muted">
                Computed from the {bookings.length} most recent bookings on your account.
              </p>
              <div className="mt-5 space-y-4">
                {(() => {
                  const counts = STATUS_ORDER.map((status) => ({
                    status,
                    count: bookings.filter((b) => b.status === status).length,
                  })).filter((row) => row.count > 0);
                  const max = Math.max(1, ...counts.map((c) => c.count));
                  if (counts.length === 0) {
                    return (
                      <p className="text-sm text-muted">
                        No bookings yet — your status breakdown will appear here.
                      </p>
                    );
                  }
                  return counts.map((row) => (
                    <div key={row.status}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">
                          {row.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-bold text-muted">{row.count}</span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-cloud">
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{ width: `${Math.max(6, (row.count / max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
              <StatCard label="Total bookings" value={String(bookingsTotal)} />
              <StatCard label="Needs action" value={String(pendingActions)} />
              <StatCard label="Completed earnings" value={money(earnings)} />
            </section>

            <section className="rounded-2xl border border-line bg-mist p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-ink">Grow your practice</h2>
              <p className="mt-1 text-sm text-muted">
                Keep your profile complete and your catalogue active to appear in search.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/become-a-professional"
                  className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
                >
                  Professional guide
                </Link>
                <Link
                  href="/support"
                  className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
                >
                  Contact support
                </Link>
              </div>
            </section>
          </div>
        )
      ) : null}
    </main>
  );
}
