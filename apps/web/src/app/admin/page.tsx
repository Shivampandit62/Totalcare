'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiGet } from '@/lib/api-client';
import { money } from '@/lib/format';
import { cn } from '@/lib/cn';
import {
  BookingsPanel,
  OrdersPanel,
  ServicesPanel,
  SpacesPanel,
  TicketsPanel,
  UsersPanel,
} from '@/components/admin/OperationsPanels';
import { CategoriesPanel } from '@/components/admin/CategoriesPanel';
import { SystemPanels } from '@/components/admin/SystemPanels';
import type {
  AdminAuditLog,
  AdminBooking,
  AdminIntegration,
  AdminOrder,
  AdminService,
  AdminSetting,
  AdminSpace,
  AdminStats,
  AdminTab,
  AdminTicket,
  AdminUser,
  ServiceCategory,
} from '@/components/admin/types';

const TABS: { id: AdminTab; label: string; href: string }[] = [
  { id: 'overview', label: 'Overview', href: '/admin' },
  { id: 'categories', label: 'Categories', href: '/admin?tab=categories' },
  { id: 'bookings', label: 'Bookings', href: '/admin?tab=bookings' },
  { id: 'users', label: 'Users', href: '/admin?tab=users' },
  { id: 'services', label: 'Services', href: '/admin?tab=services' },
  { id: 'spaces', label: 'Spaces', href: '/admin?tab=spaces' },
  { id: 'orders', label: 'Orders', href: '/admin?tab=orders' },
  { id: 'tickets', label: 'Tickets', href: '/admin?tab=tickets' },
  { id: 'system', label: 'System & Settings', href: '/admin?tab=system' },
];

function parseTab(raw: string | null): AdminTab {
  if (raw && TABS.some((t) => t.id === raw)) return raw as AdminTab;
  return 'overview';
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-none flex-1 px-6 py-10">
          <div className="skeleton h-4 w-32 rounded" />
          <div className="skeleton mt-3 h-9 w-72 max-w-full rounded" />
          <AdminSkeleton />
        </main>
      }
    >
      <AdminPageInner />
    </Suspense>
  );
}

function AdminPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseTab(searchParams?.get('tab') ?? null);
  const { user, ready } = useAuth();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [spaces, setSpaces] = useState<AdminSpace[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [integrations, setIntegrations] = useState<AdminIntegration[]>([]);
  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const isAdmin =
    !!user &&
    (user.roles.includes('SUPER_ADMIN') || user.roles.includes('ORG_ADMIN'));

  useEffect(() => {
    if (!ready) return;
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [s, u, b, sv, cat, sp, ord, tk, i, st, a] = await Promise.all([
          apiGet<AdminStats>('/admin/stats', true),
          apiGet<{ items: AdminUser[] }>('/users?limit=50', true),
          apiGet<{ items: AdminBooking[] }>('/bookings?limit=50', true),
          apiGet<{ items: AdminService[] }>('/services?limit=100', true),
          apiGet<{ items: ServiceCategory[] }>('/services/categories/admin', true),
          apiGet<{ items: AdminSpace[] }>('/spaces?limit=50', true),
          apiGet<{ items: AdminOrder[] }>('/orders?limit=50', true),
          apiGet<{ items: AdminTicket[] }>('/tickets?limit=50', true),
          apiGet<{ items: AdminIntegration[] }>('/integrations', true),
          apiGet<{ items: AdminSetting[] }>('/admin/settings', true),
          apiGet<{ items: AdminAuditLog[] }>('/admin/audit-logs?limit=30', true),
        ]);
        if (cancelled) return;
        setStats(s);
        setUsers(u.items || []);
        setBookings(b.items || []);
        setServices(sv.items || []);
        setCategories(cat.items || []);
        setSpaces(sp.items || []);
        setOrders(ord.items || []);
        setTickets(tk.items || []);
        setIntegrations(i.items || []);
        setSettings(st.items || []);
        setLogs(a.items || []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user, isAdmin, reload]);

  useEffect(() => {
    setMsg(null);
    setError(null);
  }, [activeTab]);

  function refresh() {
    setReload((n) => n + 1);
  }

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-none flex-1 px-6 py-10">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton mt-3 h-9 w-72 max-w-full rounded" />
        <AdminSkeleton />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Administration</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
          Admin sign-in required
        </h1>
        <p className="mt-3 text-sm text-muted">Log in with an admin account to continue.</p>
        <Link
          href="/login?next=/admin"
          className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Log in
        </Link>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Administration</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Admins only</h1>
        <p className="mt-3 text-sm text-muted">Your roles: {user.roles.join(', ') || 'none'}</p>
        <Link
          href="/dashboard"
          className="mt-6 rounded-full border border-line px-6 py-3 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <main className="mx-auto w-full max-w-none flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">
              NeedSpire Control Center
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {currentTabMeta.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
          >
            Refresh data
          </button>
        </div>

        {error ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-5 py-3.5">
            <p className="text-sm font-semibold text-danger">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="rounded-full border border-danger/40 px-4 py-1 text-xs font-bold text-danger"
            >
              Retry
            </button>
          </div>
        ) : null}
        {msg ? (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-2.5 text-sm font-semibold text-success">
            <span>{msg}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setMsg(null)}
              className="rounded-full px-1.5 text-success/80 hover:text-success"
            >
              ✕
            </button>
          </div>
        ) : null}

        <div className="mt-6">
          {loading && !stats && !error ? (
            <AdminSkeleton />
          ) : activeTab === 'overview' && stats ? (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat label="Users" value={stats.users} onClick={() => router.push('/admin?tab=users')} />
                <Stat label="Bookings" value={stats.bookingsTotal} onClick={() => router.push('/admin?tab=bookings')} />
                <Stat label="Captured revenue" value={money(stats.capturedRevenue)} />
                <Stat label="Open tickets" value={stats.openTickets} onClick={() => router.push('/admin?tab=tickets')} />
                <Stat label="Active services" value={stats.services} onClick={() => router.push('/admin?tab=services')} />
                <Stat label="Spaces" value={stats.spaces} onClick={() => router.push('/admin?tab=spaces')} />
                <Stat label="Orders" value={stats.orders} onClick={() => router.push('/admin?tab=orders')} />
                <Stat label="Active events" value={stats.activeEvents} />
              </div>

              {stats.bookingsByStatus && Object.keys(stats.bookingsByStatus).length > 0 ? (
                <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">
                    Bookings Breakdown
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {Object.entries(stats.bookingsByStatus).map(([status, count]) => (
                      <div key={status} className="rounded-xl border border-line-soft bg-mist p-3">
                        <p className="text-xs font-bold text-muted">{status}</p>
                        <p className="mt-1 text-xl font-extrabold text-ink">{count}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : activeTab === 'categories' ? (
            <CategoriesPanel
              categories={categories}
              onSuccess={setMsg}
              onError={setError}
              onRefresh={refresh}
            />
          ) : activeTab === 'bookings' ? (
            <BookingsPanel bookings={bookings} onSuccess={setMsg} onError={setError} onRefresh={refresh} />
          ) : activeTab === 'users' ? (
            <UsersPanel
              users={users}
              currentUserId={user.id}
              onSuccess={setMsg}
              onError={setError}
              onRefresh={refresh}
            />
          ) : activeTab === 'services' ? (
            <ServicesPanel
              services={services}
              categories={categories}
              onSuccess={setMsg}
              onError={setError}
              onRefresh={refresh}
            />
          ) : activeTab === 'spaces' ? (
            <SpacesPanel spaces={spaces} onSuccess={setMsg} onError={setError} onRefresh={refresh} />
          ) : activeTab === 'orders' ? (
            <OrdersPanel orders={orders} onSuccess={setMsg} onError={setError} onRefresh={refresh} />
          ) : activeTab === 'tickets' ? (
            <TicketsPanel tickets={tickets} onSuccess={setMsg} onError={setError} onRefresh={refresh} />
          ) : activeTab === 'system' ? (
            <SystemPanels
              integrations={integrations}
              settings={settings}
              logs={logs}
              onSuccess={setMsg}
              onError={setError}
              onRefresh={refresh}
            />
          ) : null}
        </div>
    </main>
  );
}

function AdminSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-line bg-surface p-5">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton mt-3 h-7 w-28 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string | number;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-line bg-surface p-5 shadow-card',
        onClick && 'cursor-pointer transition hover:border-brand',
      )}
    >
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-ink">{value}</p>
    </div>
  );
}
