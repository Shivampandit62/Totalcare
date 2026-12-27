'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime, initials, money } from '@/lib/format';

type View = 'overview' | 'bookings' | 'orders' | 'tickets' | 'notifications';
const VIEW_KEYS: View[] = ['overview', 'bookings', 'orders', 'tickets', 'notifications'];

type Booking = {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  address: string;
  notes?: string | null;
  quotedTotal: string | number;
  quantity?: number;
  service?: { id: string; title: string; slug: string } | null;
  providerProfile?: { id: string; displayName: string; city?: string | null } | null;
  payment?: { id: string; status: string; amount: string | number } | null;
};

type Order = {
  id: string;
  number: string;
  status: string;
  totalAmount: string | number;
  invoice?: { number: string; status: string } | null;
};

type Ticket = {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  createdAt: string;
};

type Notification = {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'border-warning/25 bg-warning/10 text-warning',
  PLACED: 'border-warning/25 bg-warning/10 text-warning',
  OPEN: 'border-warning/25 bg-warning/10 text-warning',
  CONFIRMED: 'border-brand-line bg-brand-soft text-brand',
  IN_PROGRESS: 'border-brand-line bg-brand-soft text-brand',
  COMPLETED: 'border-success/25 bg-success/10 text-success',
  RESOLVED: 'border-success/25 bg-success/10 text-success',
  CLOSED: 'border-success/25 bg-success/10 text-success',
  PAID: 'border-success/25 bg-success/10 text-success',
  CAPTURED: 'border-success/25 bg-success/10 text-success',
  CANCELLED: 'border-danger/25 bg-danger/10 text-danger',
  REFUNDED: 'border-danger/25 bg-danger/10 text-danger',
};

const HEADERS: Record<View, { eyebrow: string; title: string; subtitle: string }> = {
  overview: {
    eyebrow: 'Customer Workspace',
    title: 'My Dashboard',
    subtitle: 'Track your bookings, assigned professionals, orders, tickets, and alerts in one place.',
  },
  bookings: {
    eyebrow: 'Appointments',
    title: 'My Bookings',
    subtitle: 'See upcoming visits, assigned professionals, slot times, and booking status.',
  },
  orders: {
    eyebrow: 'Purchases',
    title: 'Orders & Invoices',
    subtitle: 'Review your order history and invoice status.',
  },
  tickets: {
    eyebrow: 'Help Center',
    title: 'Support Tickets',
    subtitle: 'Track open complaints and support requests with our team.',
  },
  notifications: {
    eyebrow: 'Updates',
    title: 'Alerts & Notifications',
    subtitle: 'Real-time booking confirmations and service updates.',
  },
};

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
      <div className="skeleton h-4 w-36 rounded" />
      <div className="skeleton mt-3 h-8 w-56 rounded" />
      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-64 w-full rounded-2xl" />
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardView />
    </Suspense>
  );
}

function DashboardView() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const view: View = VIEW_KEYS.includes(rawTab as View) ? (rawTab as View) : 'overview';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (rawTab === 'profile') router.replace('/profile');
  }, [rawTab, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [b, o, t, n] = await Promise.all([
        apiGet<{ items: Booking[] }>('/bookings?limit=50', true),
        apiGet<{ items: Order[] }>('/orders?limit=50', true),
        apiGet<{ items: Ticket[] }>('/tickets?limit=50', true),
        apiGet<{ items: Notification[] }>('/notifications', true),
      ]);
      setBookings(b.items || []);
      setOrders(o.items || []);
      setTickets(t.items || []);
      setNotifications(n.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user) void load();
    else if (ready && !user) setLoading(false);
  }, [ready, user, load]);

  function goView(next: View) {
    router.replace(next === 'overview' ? '/dashboard' : `/dashboard?tab=${next}`, { scroll: false });
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await apiPatch(`/bookings/${cancelTarget.id}/status`, { status: 'CANCELLED' }, true);
      setCancelTarget(null);
      await load();
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  }

  async function markAllRead() {
    await apiPost('/notifications/read-all', {}, true);
    await load();
  }

  async function markRead(id: string) {
    await apiPatch(`/notifications/${id}/read`, {}, true);
    await load();
  }

  if (!ready) return <PageSkeleton />;

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Sign in required</h1>
        <p className="mt-2 text-sm text-muted">
          Log in to track your bookings, orders, tickets, and notifications.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login?next=/dashboard"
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

  const canCancel = (s: string) => s === 'PENDING' || s === 'CONFIRMED' || s === 'IN_PROGRESS';
  const activeBookings = bookings.filter((b) => canCancel(b.status));
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
  const totalSpent = [...activeBookings, ...completedBookings].reduce(
    (s, b) => s + (Number(b.quotedTotal) || 0),
    0,
  );
  const unread = notifications.filter((n) => !n.readAt).length;
  const openTickets = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED');
  const head = HEADERS[view];

  function renderBookingCard(b: Booking) {
    return (
      <article
        key={b.id}
        className="rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:border-brand/40"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {b.service?.slug ? (
                <Link
                  href={`/services/${b.service.slug}`}
                  className="text-base font-extrabold text-ink transition hover:text-brand"
                >
                  {b.service.title}
                </Link>
              ) : (
                <p className="text-base font-extrabold text-ink">
                  {b.service?.title || 'Service booking'}
                </p>
              )}
              <StatusPill status={b.status} />
            </div>
            {b.providerProfile?.displayName ? (
              <p className="mt-1 text-xs font-bold text-brand">
                Assigned Professional: {b.providerProfile.displayName}
                {b.providerProfile.city ? ` · ${b.providerProfile.city}` : ''}
              </p>
            ) : null}
            <p className="mt-1.5 text-xs text-muted">
              {formatDateTime(b.slotStart)}
              {b.slotEnd ? ` – ${formatDateTime(b.slotEnd)}` : ''}
            </p>
            <p className="mt-1 text-xs text-muted">{b.address}</p>
            {b.notes ? (
              <p className="mt-2 rounded-xl border border-line-soft bg-mist px-3 py-1.5 text-xs text-ink-soft">
                <span className="font-bold text-ink">Your note:</span> {b.notes}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
            <p className="text-lg font-extrabold text-ink">{money(Number(b.quotedTotal) || 0)}</p>
            <span className="text-[11px] font-semibold text-muted">
              {b.payment ? `Payment: ${b.payment.status.replace(/_/g, ' ')}` : 'Pay on service'}
            </span>
          </div>
        </div>
        {canCancel(b.status) ? (
          <div className="mt-4 flex justify-end border-t border-line-soft pt-3">
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setCancelTarget(b);
              }}
              className="rounded-full border border-danger/35 px-4 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10"
            >
              Cancel booking
            </button>
          </div>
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
        <div className="flex flex-wrap gap-2">
          <Link
            href="/services"
            className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
          >
            + Book a service
          </Link>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
      ) : null}

      {!loading && error ? (
        <div className="rounded-2xl border border-danger/25 bg-danger/5 p-6 text-center">
          <p className="text-sm font-bold text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink"
          >
            Try again
          </button>
        </div>
      ) : null}

      {/* ===================== FULL CUSTOMER OVERVIEW ===================== */}
      {!loading && !error && view === 'overview' ? (
        <div className="space-y-6">
          {/* Customer Identity Strip */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold text-white">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-extrabold text-ink">{user.name}</h2>
                <p className="truncate text-sm text-muted">{user.email}</p>
                <span className="mt-1.5 inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand">
                  Verified Customer
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/offers"
                className="rounded-full border border-line px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                View Offers
              </Link>
              <Link
                href="/profile"
                className="rounded-full border border-line px-4 py-2 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                Edit Profile
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-danger/35 px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger/10"
              >
                Log out
              </button>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => goView('bookings')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Active Bookings</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{activeBookings.length}</p>
              <p className="mt-1 text-xs text-muted">{bookings.length} total bookings</p>
            </button>
            <button
              type="button"
              onClick={() => goView('bookings')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Total Spend</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{money(totalSpent)}</p>
              <p className="mt-1 text-xs text-muted">{completedBookings.length} completed</p>
            </button>
            <button
              type="button"
              onClick={() => goView('tickets')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Support Tickets</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{openTickets.length}</p>
              <p className="mt-1 text-xs text-muted">{orders.length} orders</p>
            </button>
            <button
              type="button"
              onClick={() => goView('notifications')}
              className="rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition hover:border-brand"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Unread Alerts</p>
              <p className="mt-2 text-3xl font-extrabold text-ink">{unread}</p>
              <p className="mt-1 text-xs text-muted">Updates &amp; status</p>
            </button>
          </section>

          {/* 2-Column Full-Width Workspace */}
          <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
            {/* Left: Active & Recent Bookings */}
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-ink">
                    Your Bookings ({bookings.length})
                  </h3>
                  <p className="text-xs text-muted">
                    Upcoming visits and recent appointments with assigned professionals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goView('bookings')}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  View all →
                </button>
              </div>
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-12 text-center">
                  <p className="text-sm font-extrabold text-ink">No bookings yet</p>
                  <p className="mt-1 text-xs text-muted">
                    Browse services to compare nearby verified professionals and book instantly.
                  </p>
                  <Link
                    href="/services"
                    className="mt-4 inline-block rounded-full bg-brand px-5 py-2 text-xs font-bold text-white"
                  >
                    Browse services
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">{bookings.slice(0, 4).map(renderBookingCard)}</div>
              )}
            </section>

            {/* Right: Alerts + Orders + Tickets + Promo */}
            <div className="space-y-6">
              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-ink">Recent Alerts ({unread})</h3>
                  <button
                    type="button"
                    onClick={() => goView('notifications')}
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    See all →
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="mt-3 text-xs text-muted">No updates yet.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {notifications.slice(0, 3).map((n) => (
                      <div
                        key={n.id}
                        className={cn(
                          'rounded-xl border p-3',
                          n.readAt ? 'border-line-soft bg-mist' : 'border-brand-line bg-brand-soft/60',
                        )}
                      >
                        <p className="text-xs font-extrabold text-ink">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-ink">Support Tickets</h3>
                  <Link href="/support" className="text-xs font-bold text-brand hover:underline">
                    + New ticket
                  </Link>
                </div>
                {tickets.length === 0 ? (
                  <p className="mt-3 text-xs text-muted">No support tickets open.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {tickets.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line-soft bg-mist px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">{t.subject}</p>
                          <p className="text-[10px] text-muted">{t.ticketNumber}</p>
                        </div>
                        <StatusPill status={t.status} />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-3xl border border-brand-line bg-brand-soft p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand">Save More</p>
                <p className="mt-1 text-sm font-extrabold text-ink">Flat 20% off with WELCOME20</p>
                <p className="mt-1 text-xs text-ink-soft">
                  Apply coupons on eligible bookings — see all active deals on Offers.
                </p>
                <Link
                  href="/offers"
                  className="mt-3 inline-block rounded-full bg-brand px-4 py-2 text-xs font-bold text-white"
                >
                  Explore Offers
                </Link>
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {/* ===================== DEDICATED VIEWS ===================== */}
      {!loading && !error && view === 'bookings' ? (
        bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
            <p className="text-base font-extrabold text-ink">No bookings yet</p>
            <Link
              href="/services"
              className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white"
            >
              Browse services
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">{bookings.map(renderBookingCard)}</div>
        )
      ) : null}

      {!loading && !error && view === 'orders' ? (
        orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
            <p className="text-base font-extrabold text-ink">No orders yet</p>
            <p className="mt-1 text-sm text-muted">Orders &amp; invoices will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orders.map((o) => (
              <article
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div>
                  <p className="text-base font-extrabold text-ink">Order {o.number}</p>
                  <p className="mt-1 text-xs text-muted">
                    {o.invoice ? `Invoice ${o.invoice.number}` : 'No invoice yet'}
                  </p>
                </div>
                <div className="text-right">
                  <StatusPill status={o.status} />
                  <p className="mt-1.5 text-base font-extrabold text-ink">
                    {money(Number(o.totalAmount) || 0)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && !error && view === 'tickets' ? (
        tickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
            <p className="text-base font-extrabold text-ink">No support tickets yet</p>
            <Link
              href="/support"
              className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white"
            >
              Raise a ticket
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tickets.map((t) => (
              <article
                key={t.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div>
                  <p className="text-xs font-extrabold text-brand">{t.ticketNumber}</p>
                  <p className="mt-1 text-sm font-bold text-ink">{t.subject}</p>
                  <p className="mt-1 text-[11px] uppercase text-muted">
                    {t.priority} · {formatDateTime(t.createdAt)}
                  </p>
                </div>
                <StatusPill status={t.status} />
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && !error && view === 'notifications' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {unread > 0 ? `${unread} unread` : 'You are all caught up'}
            </p>
            <button
              type="button"
              disabled={unread === 0}
              onClick={() => void markAllRead()}
              className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-brand disabled:opacity-40"
            >
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center text-sm text-muted">
              No notifications yet.
            </p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {notifications.map((n) => (
                <article
                  key={n.id}
                  className={cn(
                    'flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-card',
                    n.readAt ? 'border-line bg-surface' : 'border-brand-line bg-brand-soft/60',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-ink">{n.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">{n.body}</p>
                    <p className="mt-1 text-[11px] text-muted">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.readAt ? (
                    <button
                      type="button"
                      onClick={() => void markRead(n.id)}
                      className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-ink hover:border-brand hover:text-brand"
                    >
                      Mark read
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Cancel Modal */}
      {cancelTarget ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-ink">Cancel this booking?</h3>
            <p className="mt-2 text-sm text-muted">
              {cancelTarget.service?.title} on {formatDateTime(cancelTarget.slotStart)}.
            </p>
            {cancelError ? (
              <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-xs font-bold text-danger">
                {cancelError}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="rounded-full border border-line px-4 py-2 text-xs font-bold text-ink"
              >
                Keep booking
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void confirmCancel()}
                className="rounded-full bg-danger px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {cancelling ? 'Cancelling…' : 'Yes, cancel'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
