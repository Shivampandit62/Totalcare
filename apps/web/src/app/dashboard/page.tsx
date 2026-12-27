'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime, initials, money } from '@/lib/format';

type Tab = 'bookings' | 'orders' | 'tickets' | 'notifications';
const TAB_KEYS: Tab[] = ['bookings', 'orders', 'tickets', 'notifications'];

type Booking = {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  address: string;
  quotedTotal: string | number;
  currency?: string;
  quantity?: number;
  service?: { id: string; title: string; slug: string } | null;
  payment?: { id: string; status: string; amount: string | number } | null;
};

type Order = {
  id: string;
  number: string;
  status: string;
  totalAmount: string | number;
  currency?: string;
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
  REQUESTED: 'border-warning/25 bg-warning/10 text-warning',
  PLACED: 'border-warning/25 bg-warning/10 text-warning',
  OPEN: 'border-warning/25 bg-warning/10 text-warning',
  SENT: 'border-warning/25 bg-warning/10 text-warning',
  CONFIRMED: 'border-brand-line bg-brand-soft text-brand',
  IN_PROGRESS: 'border-brand-line bg-brand-soft text-brand',
  ACCEPTED: 'border-brand-line bg-brand-soft text-brand',
  IN_REVIEW: 'border-brand-line bg-brand-soft text-brand',
  COMPLETED: 'border-success/25 bg-success/10 text-success',
  RESOLVED: 'border-success/25 bg-success/10 text-success',
  CLOSED: 'border-success/25 bg-success/10 text-success',
  PAID: 'border-success/25 bg-success/10 text-success',
  CAPTURED: 'border-success/25 bg-success/10 text-success',
  CANCELLED: 'border-danger/25 bg-danger/10 text-danger',
  REJECTED: 'border-danger/25 bg-danger/10 text-danger',
  REFUNDED: 'border-danger/25 bg-danger/10 text-danger',
  FAILED: 'border-danger/25 bg-danger/10 text-danger',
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
      <p className="text-sm font-extrabold text-danger">Could not load your data</p>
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

function PageSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
      <div className="skeleton h-4 w-28 rounded" />
      <div className="skeleton mt-3 h-8 w-56 rounded" />
      <div className="skeleton mt-6 h-32 w-full rounded-2xl" />
      <div className="skeleton mt-6 h-11 w-full rounded-xl" />
      <ListSkeleton />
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

  const tab: Tab = TAB_KEYS.includes(rawTab as Tab) ? (rawTab as Tab) : 'bookings';

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [b, o, t, n] = await Promise.all([
        apiGet<{ items: Booking[] }>('/bookings?limit=50', true),
        apiGet<{ items: Order[] }>('/orders?limit=50', true),
        apiGet<{ items: Ticket[] }>('/tickets?limit=50', true),
        apiGet<{ items: Notification[]; unread: number }>('/notifications?limit=50', true),
      ]);
      setBookings(b.items || []);
      setOrders(o.items || []);
      setTickets(t.items || []);
      setNotifications(n.items || []);
      setUnread(n.unread || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    void load();
  }, [ready, user, load]);

  useEffect(() => {
    if (rawTab === 'profile') router.replace('/profile');
  }, [rawTab, router]);

  function selectTab(key: Tab) {
    router.replace(`/dashboard?tab=${key}`, { scroll: false });
  }

  async function markAllRead() {
    try {
      await apiPost('/notifications/read-all', {});
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })),
      );
      setUnread(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as read');
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelBusy(true);
    setCancelError(null);
    try {
      await apiPatch(`/bookings/${cancelTarget.id}/status`, { status: 'CANCELLED' }, true);
      setCancelTarget(null);
      await load();
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancelBusy(false);
    }
  }

  if (!ready) return <PageSkeleton />;

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-lg font-extrabold text-brand">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-7 w-7" aria-hidden>
            <path d="M16 19v-1.5A3.5 3.5 0 0012.5 14h-5A3.5 3.5 0 004 17.5V19" strokeLinecap="round" />
            <circle cx="10" cy="8" r="3.2" />
            <path d="M18 8.5h4M20 6.5v4" strokeLinecap="round" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Sign in required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Log in to view your bookings, orders, tickets and notifications.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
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

  if (rawTab === 'profile') return <PageSkeleton />;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'bookings', label: 'Bookings', count: bookings.length },
    { key: 'orders', label: 'Orders', count: orders.length },
    { key: 'tickets', label: 'Tickets', count: tickets.length },
    { key: 'notifications', label: 'Notifications', count: unread },
  ];

  const canCancel = (status: string) =>
    status === 'PENDING' || status === 'CONFIRMED' || status === 'IN_PROGRESS';

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Your account</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Dashboard
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/services"
            className="rounded-full border border-line px-4 py-2 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Book a service
          </Link>
          <Link
            href="/support"
            className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Get help
          </Link>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-extrabold text-brand">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-extrabold text-ink sm:text-lg">{user.name}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(user.roles.length ? user.roles : ['CUSTOMER']).map((role) => (
                <span
                  key={role}
                  className="rounded-full border border-line bg-cloud px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-soft"
                >
                  {role.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link
              href="/profile"
              className="flex-1 rounded-full border border-line px-4 py-2.5 text-center text-sm font-bold text-ink transition hover:border-brand hover:text-brand sm:flex-none"
            >
              Edit profile
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex-1 rounded-full border border-line px-4 py-2.5 text-sm font-bold text-danger transition hover:border-danger hover:bg-danger/5 sm:flex-none"
            >
              Logout
            </button>
          </div>
        </div>
      </section>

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
              {t.count > 0 ? (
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

      {loading ? <ListSkeleton /> : null}

      {!loading && error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {!loading && !error && tab === 'bookings' ? (
        bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            body="When you book a service, it will show up here with its status and time slot."
            href="/services"
            cta="Browse services"
          />
        ) : (
          <div className="mt-6 space-y-3">
            {bookings.map((b) => (
              <article
                key={b.id}
                className="rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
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
                    <p className="mt-1.5 text-sm text-muted">
                      {formatDateTime(b.slotStart)}
                      {b.slotEnd ? ` – ${formatDateTime(b.slotEnd)}` : ''}
                    </p>
                    <p className="mt-1 text-sm text-muted">{b.address}</p>
                    {b.quantity && b.quantity > 1 ? (
                      <p className="mt-1 text-xs font-bold text-ink-soft">Qty × {b.quantity}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <StatusPill status={b.status} />
                    <p className="text-base font-extrabold text-ink">
                      {money(Number(b.quotedTotal))}
                    </p>
                    {b.payment ? (
                      <span className="text-xs font-semibold text-muted">
                        Payment · {b.payment.status.replace(/_/g, ' ')}
                      </span>
                    ) : null}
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
                      className="rounded-full border border-line px-4 py-2 text-sm font-bold text-danger transition hover:border-danger hover:bg-danger/5"
                    >
                      Cancel booking
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && !error && tab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            body="Orders created from your bookings and add-ons will appear here."
            href="/services"
            cta="Browse services"
          />
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((o) => (
              <article
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div className="min-w-0">
                  <p className="text-base font-extrabold text-ink">Order {o.number}</p>
                  <p className="mt-1 text-sm text-muted">
                    {o.invoice ? `Invoice ${o.invoice.number}` : 'No invoice yet'}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <StatusPill status={o.status} />
                  <p className="text-base font-extrabold text-ink">
                    {money(Number(o.totalAmount))}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && !error && tab === 'tickets' ? (
        tickets.length === 0 ? (
          <EmptyState
            title="No tickets yet"
            body="Facing an issue with a booking or payment? Open a ticket and our team will reply here."
            href="/support"
            cta="Open a ticket"
          />
        ) : (
          <div className="mt-6 space-y-3">
            {tickets.map((t) => (
              <article
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-brand">{t.ticketNumber}</p>
                  <p className="mt-0.5 break-words text-base font-bold text-ink">{t.subject}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-muted">
                    {t.priority} priority · {formatDateTime(t.createdAt)}
                  </p>
                </div>
                <StatusPill status={t.status} />
              </article>
            ))}
          </div>
        )
      ) : null}

      {!loading && !error && tab === 'notifications' ? (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {unread > 0 ? `${unread} unread` : 'You are all caught up'}
            </p>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unread === 0}
              className="rounded-full border border-line px-4 py-2 text-xs font-bold text-brand transition hover:border-brand disabled:cursor-not-allowed disabled:opacity-40"
            >
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              body="Booking updates, confirmations and offers will land here."
              href="/services"
              cta="Browse services"
            />
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <article
                  key={n.id}
                  className={cn(
                    'rounded-2xl border p-4 sm:p-5',
                    n.readAt
                      ? 'border-line bg-mist'
                      : 'border-brand-line bg-brand-soft/60 shadow-card',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2">
                      {!n.readAt ? (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                          aria-label="Unread"
                        />
                      ) : null}
                      <p className="text-sm font-extrabold text-ink">{n.title}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{n.body}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {cancelTarget ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="presentation"
          onClick={() => {
            if (!cancelBusy) setCancelTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-float animate-pop-in"
          >
            <h2 id="cancel-dialog-title" className="text-lg font-extrabold text-ink">
              Cancel this booking?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {cancelTarget.service?.title || 'This booking'} on{' '}
              {formatDateTime(cancelTarget.slotStart)} will be cancelled. This cannot be undone.
            </p>
            {cancelError ? (
              <p className="mt-3 rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-sm font-semibold text-danger">
                {cancelError}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelBusy}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand disabled:opacity-50"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={() => void confirmCancel()}
                disabled={cancelBusy}
                className="rounded-full bg-danger px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {cancelBusy ? 'Cancelling…' : 'Yes, cancel booking'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
