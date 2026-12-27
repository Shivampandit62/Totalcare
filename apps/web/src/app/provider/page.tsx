'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDuration, initials, money } from '@/lib/format';
import {
  EarningsTab,
  NotificationsTab,
  ProfileTab,
  ReviewsTab,
  ScheduleTab,
  type ProviderNotification,
  type ProviderProfileData,
  type ProviderReviewItem,
} from '@/components/provider/ProviderExtraTabs';

type Tab =
  | 'dashboard'
  | 'bookings'
  | 'services'
  | 'earnings'
  | 'schedule'
  | 'reviews'
  | 'notifications'
  | 'profile';

const TAB_KEYS: Tab[] = [
  'dashboard',
  'bookings',
  'services',
  'earnings',
  'schedule',
  'reviews',
  'notifications',
  'profile',
];

const PRO_ROLES = ['PROVIDER', 'STAFF', 'ORG_ADMIN', 'SUPER_ADMIN'];

type Booking = {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  address: string;
  notes?: string | null;
  quotedTotal: string | number;
  quantity?: number;
  customer?: { id: string; name: string; email: string; phone?: string | null } | null;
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
};

type ServiceCategory = { id: string; name: string; slug: string };
type Paged<T> = { items: T[]; total?: number };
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
  CONFIRMED: 'border-brand-line bg-brand-soft text-brand',
  IN_PROGRESS: 'border-brand-line bg-brand-soft text-brand',
  COMPLETED: 'border-success/25 bg-success/10 text-success',
  ACTIVE: 'border-success/25 bg-success/10 text-success',
  CANCELLED: 'border-danger/25 bg-danger/10 text-danger',
  REFUNDED: 'border-danger/25 bg-danger/10 text-danger',
  INACTIVE: 'border-line bg-cloud text-ink-soft',
};

const SECTION_TITLES: Record<Tab, { eyebrow: string; title: string; subtitle: string }> = {
  dashboard: {
    eyebrow: 'Provider Studio',
    title: 'Overview Dashboard',
    subtitle: 'Everything about your requests, schedule, services, and earnings in one place.',
  },
  bookings: {
    eyebrow: 'Requests & Jobs',
    title: 'Bookings',
    subtitle: 'Accept incoming requests, track active jobs, and manage customer visits.',
  },
  services: {
    eyebrow: 'Your Catalog',
    title: 'My Services',
    subtitle: 'Create, price, and control visibility for services on your profile.',
  },
  earnings: {
    eyebrow: 'Revenue & Ledger',
    title: 'Earnings',
    subtitle: 'Track completed payouts, expected pipeline value, and every booking amount.',
  },
  schedule: {
    eyebrow: 'Working Hours',
    title: 'Availability Schedule',
    subtitle: 'Choose the days and hours when customers can book you.',
  },
  reviews: {
    eyebrow: 'Reputation',
    title: 'Customer Reviews',
    subtitle: 'Read ratings and feedback from customers and post replies.',
  },
  notifications: {
    eyebrow: 'Activity',
    title: 'Alerts & Notifications',
    subtitle: 'Stay updated on new booking requests and status changes.',
  },
  profile: {
    eyebrow: 'Public Identity',
    title: 'Provider Profile',
    subtitle: 'Manage the details customers see when comparing nearby professionals.',
  },
};

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';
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

function PageSkeleton() {
  return (
    <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton mt-3 h-8 w-64 rounded" />
      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-72 w-full rounded-2xl" />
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
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: Tab = TAB_KEYS.includes(rawTab as Tab) ? (rawTab as Tab) : 'dashboard';

  const authorized = !!user && user.roles.some((r) => PRO_ROLES.includes(r));

  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProviderProfileData | null>(null);
  const [reviews, setReviews] = useState<ProviderReviewItem[]>([]);
  const [reviewStats, setReviewStats] = useState({ ratingAvg: 0, ratingCount: 0 });
  const [notifications, setNotifications] = useState<ProviderNotification[]>([]);

  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [bookingSearch, setBookingSearch] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<string | null>(null);

  const [serviceBusy, setServiceBusy] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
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
      const res = await apiGet<Paged<Booking>>('/bookings?limit=100', true);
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
        apiGet<Paged<ProviderService>>('/services/mine', true),
        apiGet<{ items: ServiceCategory[] }>('/services/categories'),
      ]);
      setServices(s.items || []);
      setCategories(c.items || []);
    } catch (err) {
      setServicesError(errText(err, 'Failed to load services'));
    }
  }, []);

  const loadExtras = useCallback(async () => {
    const [profRes, revRes, notifRes] = await Promise.allSettled([
      apiGet<ProviderProfileData>('/services/provider/me', true),
      apiGet<{ items: ProviderReviewItem[]; ratingAvg: number; ratingCount: number }>(
        '/services/provider/me/reviews',
        true,
      ),
      apiGet<{ items: ProviderNotification[] }>('/notifications', true),
    ]);
    if (profRes.status === 'fulfilled') setProfile(profRes.value);
    if (revRes.status === 'fulfilled') {
      setReviews(revRes.value.items || []);
      setReviewStats({
        ratingAvg: revRes.value.ratingAvg ?? 0,
        ratingCount: revRes.value.ratingCount ?? 0,
      });
    }
    if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.items || []);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadBookings(), loadServices(), loadExtras()]);
    setLoading(false);
  }, [loadBookings, loadServices, loadExtras]);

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

  function goTab(next: Tab, nextFilter?: FilterKey) {
    if (nextFilter) setFilter(nextFilter);
    router.replace(next === 'dashboard' ? '/provider' : `/provider?tab=${next}`, { scroll: false });
  }

  async function transition(booking: Booking, status: string) {
    setActingId(booking.id);
    setRowErrors((prev) => ({ ...prev, [booking.id]: '' }));
    try {
      await apiPatch(`/bookings/${booking.id}/status`, { status }, true);
      setFlash(
        status === 'CONFIRMED'
          ? `Accepted booking for ${booking.customer?.name || 'customer'}!`
          : status === 'COMPLETED'
            ? `Marked job completed (+${money(Number(booking.quotedTotal) || 0)})`
            : `Booking updated → ${status.replace(/_/g, ' ')}`,
      );
      await Promise.all([loadBookings(), loadExtras()]);
    } catch (err) {
      setRowErrors((prev) => ({ ...prev, [booking.id]: errText(err, 'Update failed') }));
    } finally {
      setActingId(null);
    }
  }

  async function submitService(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters.';
    if (form.description.trim().length < 10) errs.description = 'Min 10 characters required.';
    if (!/^\d+(\.\d{1,2})?$/.test(form.basePrice.trim()) || Number(form.basePrice) <= 0) {
      errs.basePrice = 'Enter a valid price greater than 0.';
    }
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
          ...(form.durationMinutes ? { durationMinutes: Number(form.durationMinutes) } : {}),
          isFeatured: form.isFeatured,
        },
        true,
      );
      setServices((prev) => [created, ...prev.filter((s) => s.id !== created.id)]);
      setForm({
        title: '',
        description: '',
        basePrice: '',
        categoryId: '',
        durationMinutes: '',
        isFeatured: false,
      });
      setShowCreateForm(false);
      setFlash(`Published "${created.title}" on your profile.`);
    } catch (err) {
      setFormError(errText(err, 'Could not create the service'));
    } finally {
      setCreating(false);
    }
  }

  async function patchService(service: ProviderService, patch: { isActive?: boolean; isFeatured?: boolean }) {
    setServiceBusy(service.id);
    try {
      const updated = await apiPatch<ProviderService>(`/services/${service.id}`, patch, true);
      setServices((prev) =>
        prev.map((s) => (s.id === updated.id ? { ...s, ...updated, category: updated.category ?? s.category } : s)),
      );
      setFlash(`Updated "${service.title}".`);
    } catch (err) {
      setFlash(errText(err, 'Service update failed'));
    } finally {
      setServiceBusy(null);
    }
  }

  if (!ready) return <PageSkeleton />;

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Sign in required</h1>
        <p className="mt-2 text-sm text-muted">
          Log in with your Service Provider account to access Provider Studio.
        </p>
        <Link
          href="/login?next=/provider"
          className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Log in
        </Link>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Provider access required</h1>
        <p className="mt-2 text-sm text-muted">
          Your account doesn&apos;t have a Service Provider role yet.
        </p>
        <Link
          href="/become-a-professional"
          className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Become a Professional
        </Link>
      </main>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === 'PENDING');
  const activeJobs = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS');
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
  const earnings = completedBookings.reduce((s, b) => s + (Number(b.quotedTotal) || 0), 0);
  const pipelineValue = [...pendingBookings, ...activeJobs].reduce(
    (s, b) => s + (Number(b.quotedTotal) || 0),
    0,
  );
  const activeServices = services.filter((s) => s.isActive !== false).length;
  const unreadNotifs = notifications.filter((n) => !n.readAt).length;
  const availabilityDays = profile?.availability?.length ?? 0;

  const q = bookingSearch.trim().toLowerCase();
  const filteredBookings = bookings.filter((b) => {
    if (filter !== 'ALL' && b.status !== filter) return false;
    if (!q) return true;
    return (
      (b.customer?.name || '').toLowerCase().includes(q) ||
      (b.service?.title || '').toLowerCase().includes(q) ||
      (b.address || '').toLowerCase().includes(q)
    );
  });

  const head = SECTION_TITLES[tab];

  function renderBookingCard(b: Booking) {
    return (
      <article
        key={b.id}
        className="rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:border-brand/40"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-extrabold text-ink">
                {b.service?.title || 'Service booking'}
              </p>
              <StatusPill status={b.status} />
            </div>
            <p className="mt-1 text-sm font-semibold text-ink-soft">
              Customer: {b.customer?.name || 'Customer'}
              {b.customer?.phone ? ` · ${b.customer.phone}` : ''}
              {b.customer?.email ? ` · ${b.customer.email}` : ''}
            </p>
            <p className="mt-1 text-xs text-muted">
              {formatDateTime(b.slotStart)}
              {b.slotEnd ? ` – ${formatDateTime(b.slotEnd)}` : ''}
            </p>
            <p className="mt-1 text-xs text-muted">{b.address}</p>
            {b.notes ? (
              <p className="mt-2 rounded-xl border border-line-soft bg-mist px-3 py-1.5 text-xs text-ink-soft">
                <span className="font-bold text-ink">Note:</span> {b.notes}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <p className="text-lg font-extrabold text-ink">{money(Number(b.quotedTotal) || 0)}</p>
            <span className="text-[11px] font-semibold text-muted">
              {b.payment?.status ? `Payment: ${b.payment.status.replace(/_/g, ' ')}` : 'Pay on service'}
            </span>
          </div>
        </div>

        {(b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS') && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-soft pt-3">
            {b.status === 'PENDING' ? (
              <button
                type="button"
                disabled={actingId !== null}
                onClick={() => void transition(b, 'CONFIRMED')}
                className="rounded-full bg-success px-5 py-2 text-xs font-extrabold text-white shadow-card transition hover:opacity-90 disabled:opacity-60"
              >
                {actingId === b.id ? 'Accepting…' : '✓ Accept Booking'}
              </button>
            ) : null}
            {b.status === 'CONFIRMED' ? (
              <button
                type="button"
                disabled={actingId !== null}
                onClick={() => void transition(b, 'IN_PROGRESS')}
                className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                {actingId === b.id ? 'Updating…' : 'Start Job'}
              </button>
            ) : null}
            {b.status === 'IN_PROGRESS' ? (
              <button
                type="button"
                disabled={actingId !== null}
                onClick={() => void transition(b, 'COMPLETED')}
                className="rounded-full bg-success px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {actingId === b.id ? 'Updating…' : 'Mark Complete'}
              </button>
            ) : null}
            <button
              type="button"
              disabled={actingId !== null}
              onClick={() => void transition(b, 'CANCELLED')}
              className="rounded-full border border-danger/35 px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger/10 disabled:opacity-60"
            >
              {b.status === 'PENDING' ? 'Reject' : 'Cancel'}
            </button>
          </div>
        )}

        {rowErrors[b.id] ? (
          <p className="mt-3 rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-xs font-bold text-danger">
            {rowErrors[b.id]}
          </p>
        ) : null}
      </article>
    );
  }

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Compact Header — ZERO duplicate tab bar (navigation lives strictly in bottom dock!) */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">{head.eyebrow}</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {head.title}
          </h1>
          <p className="mt-1 text-sm text-muted">{head.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
        >
          Refresh data
        </button>
      </div>

      {flash ? (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-bold text-success">
          <span>{flash}</span>
          <button
            type="button"
            onClick={() => setFlash(null)}
            className="text-xs font-extrabold opacity-80 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
      ) : null}

      {/* ===================== FULL DASHBOARD OVERVIEW ===================== */}
      {!loading && tab === 'dashboard' ? (
        <div className="space-y-6">
          {/* Provider Identity Strip */}
          <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold text-white">
                {initials(profile?.displayName || user.name)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-extrabold text-ink">
                    {profile?.displayName || user.name}
                  </h2>
                  <span
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase',
                      profile?.verifiedAt
                        ? 'border-success/30 bg-success/10 text-success'
                        : 'border-warning/30 bg-warning/10 text-warning',
                    )}
                  >
                    {profile?.verifiedAt ? '✓ Verified' : 'Pending Verification'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm text-ink-soft">
                  {profile?.headline || 'Service Professional on NeedSpire'}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                  <span>{profile?.address || profile?.city || 'Area not set'}</span>
                  <span>· {profile?.yearsExp != null ? `${profile.yearsExp} yrs exp` : 'New pro'}</span>
                  <span>
                    ·{' '}
                    <span className="font-bold text-amber-500">
                      ★ {reviewStats.ratingCount > 0 ? reviewStats.ratingAvg.toFixed(1) : 'New'}
                    </span>{' '}
                    ({reviewStats.ratingCount} reviews)
                  </span>
                  <span>· {availabilityDays} working days set</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => goTab('services')}
                className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                + Add Service
              </button>
              <button
                type="button"
                onClick={() => goTab('profile')}
                className="rounded-full border border-line px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                Edit Profile
              </button>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => goTab('bookings', 'PENDING')}
              className={cn(
                'rounded-2xl border p-5 text-left shadow-card transition hover:border-brand',
                pendingBookings.length > 0
                  ? 'border-warning/40 bg-warning/10'
                  : 'border-line bg-surface',
              )}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Pending Requests</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{pendingBookings.length}</p>
              <p className="mt-1 text-xs text-muted">Waiting to accept/reject</p>
            </button>
            <button
              type="button"
              onClick={() => goTab('bookings', 'CONFIRMED')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Active Jobs</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{activeJobs.length}</p>
              <p className="mt-1 text-xs text-muted">{bookingsTotal} total bookings</p>
            </button>
            <button
              type="button"
              onClick={() => goTab('earnings')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Completed Earnings</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{money(earnings)}</p>
              <p className="mt-1 text-xs text-muted">Pipeline: {money(pipelineValue)}</p>
            </button>
            <button
              type="button"
              onClick={() => goTab('services')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">My Services</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{activeServices}</p>
              <p className="mt-1 text-xs text-muted">{unreadNotifs} unread alerts</p>
            </button>
          </section>

          {/* 2-Column Full-Width Workspace */}
          <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
            {/* Left: Pending Requests + Active Jobs */}
            <div className="space-y-6">
              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      Pending Requests ({pendingBookings.length})
                    </h3>
                    <p className="text-xs text-muted">Respond quickly to win customer bookings.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goTab('bookings', 'PENDING')}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    View all →
                  </button>
                </div>
                {pendingBookings.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line bg-mist px-4 py-8 text-center text-sm text-muted">
                    No pending booking requests right now.
                  </p>
                ) : (
                  <div className="space-y-3">{pendingBookings.slice(0, 3).map(renderBookingCard)}</div>
                )}
              </section>

              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      Upcoming &amp; Active Jobs ({activeJobs.length})
                    </h3>
                    <p className="text-xs text-muted">Confirmed visits and jobs currently in progress.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goTab('bookings', 'CONFIRMED')}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    Manage all →
                  </button>
                </div>
                {activeJobs.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line bg-mist px-4 py-8 text-center text-sm text-muted">
                    Accepted jobs will appear here until you start and complete them.
                  </p>
                ) : (
                  <div className="space-y-3">{activeJobs.slice(0, 3).map(renderBookingCard)}</div>
                )}
              </section>
            </div>

            {/* Right: Status Pipeline + Earnings + Schedule + Alerts */}
            <div className="space-y-6">
              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
                <h3 className="text-base font-extrabold text-ink">Booking Status Pipeline</h3>
                <div className="mt-4 space-y-3">
                  {STATUS_ORDER.map((status) => {
                    const count = bookings.filter((b) => b.status === status).length;
                    const max = Math.max(1, bookings.length);
                    return (
                      <div key={status}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-ink-soft">{status.replace(/_/g, ' ')}</span>
                          <span className="font-extrabold text-ink">{count}</span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-cloud">
                          <div
                            className="h-full rounded-full bg-brand transition-all"
                            style={{ width: count > 0 ? `${Math.max(6, (count / max) * 100)}%` : '0%' }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-ink">Schedule Snapshot</h3>
                  <button
                    type="button"
                    onClick={() => goTab('schedule')}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    Edit →
                  </button>
                </div>
                <p className="mt-2 text-sm text-muted">
                  {availabilityDays > 0
                    ? `You have ${availabilityDays} active working ${availabilityDays === 1 ? 'day' : 'days'} configured.`
                    : 'No working hours set yet — configure your weekly schedule so customers know when you are available.'}
                </p>
              </section>

              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-ink">Recent Alerts ({unreadNotifs})</h3>
                  <button
                    type="button"
                    onClick={() => goTab('notifications')}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    See all →
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="mt-3 text-xs text-muted">All caught up — no alerts yet.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {notifications.slice(0, 3).map((n) => (
                      <div key={n.id} className="rounded-xl border border-line-soft bg-mist p-3">
                        <p className="text-xs font-extrabold text-ink">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {/* ===================== BOOKINGS MANAGER ===================== */}
      {!loading && tab === 'bookings' ? (
        bookingsError ? (
          <p className="rounded-2xl border border-danger/25 bg-danger/5 p-6 text-sm text-danger">
            {bookingsError}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
                      filter === f.key
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
                    )}
                  >
                    {f.label}{' '}
                    <span className="ml-1 opacity-75">
                      {f.key === 'ALL'
                        ? bookings.length
                        : bookings.filter((b) => b.status === f.key).length}
                    </span>
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search customer, service, address…"
                className="w-full max-w-xs rounded-full border border-line bg-surface px-4 py-2 text-xs text-ink placeholder:text-muted outline-none focus:border-brand"
              />
            </div>

            {filteredBookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
                <p className="text-base font-extrabold text-ink">No bookings match this view</p>
                <p className="mt-1 text-sm text-muted">
                  Incoming customer bookings will show up here with Accept / Reject controls.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {filteredBookings.map(renderBookingCard)}
              </div>
            )}
          </div>
        )
      ) : null}

      {/* ===================== MY SERVICES ===================== */}
      {!loading && tab === 'services' ? (
        servicesError ? (
          <p className="rounded-2xl border border-danger/25 bg-danger/5 p-6 text-sm text-danger">
            {servicesError}
          </p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">
                {services.length} custom {services.length === 1 ? 'service' : 'services'} on your profile
              </p>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                {showCreateForm ? 'Close form' : '+ Create new service'}
              </button>
            </div>

            {showCreateForm ? (
              <form
                onSubmit={(e) => void submitService(e)}
                className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6"
              >
                {formError ? (
                  <p className="mb-4 rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-xs font-bold text-danger">
                    {formError}
                  </p>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block sm:col-span-2">
                    <span className={LABEL}>Title</span>
                    <input
                      className={INPUT}
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g. Premium Beard & Facial Package"
                    />
                    {formErrors.title ? (
                      <span className="mt-1 block text-xs text-danger">{formErrors.title}</span>
                    ) : null}
                  </label>
                  <label className="block">
                    <span className={LABEL}>Base Price (₹)</span>
                    <input
                      className={INPUT}
                      inputMode="decimal"
                      value={form.basePrice}
                      onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
                      placeholder="499"
                    />
                    {formErrors.basePrice ? (
                      <span className="mt-1 block text-xs text-danger">{formErrors.basePrice}</span>
                    ) : null}
                  </label>
                  <label className="block">
                    <span className={LABEL}>Category</span>
                    <select
                      className={INPUT}
                      value={form.categoryId}
                      onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    >
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className={LABEL}>Duration (min)</span>
                    <input
                      className={INPUT}
                      inputMode="numeric"
                      value={form.durationMinutes}
                      onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                      placeholder="60"
                    />
                  </label>
                  <label className="flex items-center gap-2 self-end pb-3">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                      className="h-4 w-4 accent-brand"
                    />
                    <span className="text-sm font-bold text-ink">Feature service</span>
                  </label>
                  <label className="block sm:col-span-2 lg:col-span-3">
                    <span className={LABEL}>Description</span>
                    <textarea
                      rows={3}
                      className={INPUT}
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Describe what is included in this service…"
                    />
                    {formErrors.description ? (
                      <span className="mt-1 block text-xs text-danger">{formErrors.description}</span>
                    ) : null}
                  </label>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
                  >
                    {creating ? 'Publishing…' : 'Publish service'}
                  </button>
                </div>
              </form>
            ) : null}

            {services.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
                <p className="text-base font-extrabold text-ink">No custom services yet</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Click &ldquo;+ Create new service&rdquo; above to publish your own offerings and pricing. Customers can already book you from the nearby professionals list.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {services.map((s) => (
                  <article
                    key={s.id}
                    className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold text-ink">{s.title}</p>
                        {s.category ? (
                          <p className="text-xs font-bold uppercase tracking-wide text-muted">
                            {s.category.name}
                          </p>
                        ) : null}
                      </div>
                      <StatusPill status={s.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </div>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{s.description}</p>
                    <p className="mt-3 text-sm font-extrabold text-ink">
                      {money(Number(s.basePrice) || 0)}{' '}
                      <span className="text-xs font-semibold text-muted">
                        · {formatDuration(s.durationMinutes)}
                      </span>
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-line-soft pt-3">
                      <button
                        type="button"
                        disabled={serviceBusy === s.id}
                        onClick={() => void patchService(s, { isActive: !s.isActive })}
                        className="flex-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        disabled={serviceBusy === s.id}
                        onClick={() => void patchService(s, { isFeatured: !s.isFeatured })}
                        className="flex-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
                      >
                        {s.isFeatured ? 'Unfeature' : 'Feature'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )
      ) : null}

      {!loading && tab === 'earnings' ? <EarningsTab bookings={bookings} /> : null}
      {!loading && tab === 'schedule' ? (
        <ScheduleTab
          initialSlots={profile?.availability || []}
          onSaved={(slots) => setProfile((prev) => (prev ? { ...prev, availability: slots } : prev))}
        />
      ) : null}
      {!loading && tab === 'reviews' ? (
        <ReviewsTab
          reviews={reviews}
          ratingAvg={reviewStats.ratingAvg}
          ratingCount={reviewStats.ratingCount}
          onChanged={() => void loadExtras()}
        />
      ) : null}
      {!loading && tab === 'notifications' ? (
        <NotificationsTab notifications={notifications} onChanged={() => void loadExtras()} />
      ) : null}
      {!loading && tab === 'profile' ? (
        <ProfileTab
          profile={profile}
          email={user.email}
          onUpdated={(updated) => setProfile(updated)}
          onLogout={logout}
        />
      ) : null}
    </main>
  );
}
