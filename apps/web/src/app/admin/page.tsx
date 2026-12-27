'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPatch } from '@/lib/api-client';
import { money } from '@/lib/format';

type Stats = {
  users: number;
  services: number;
  spaces: number;
  orders: number;
  bookingsTotal: number;
  capturedRevenue: number;
  openTickets: number;
  activeEvents: number;
  bookingsByStatus?: Record<string, number>;
};

type Integration = {
  id: string;
  provider: string;
  label: string;
  isActive: boolean;
  hasCredentials: boolean;
  lastSyncAt: string | null;
};

type AuditLog = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  actor?: { name: string; email: string } | null;
};

export default function AdminPage() {
  const { user, ready } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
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
        const [s, i, a] = await Promise.all([
          apiGet<Stats>('/admin/stats', true),
          apiGet<{ items: Integration[] }>('/integrations', true),
          apiGet<{ items: AuditLog[] }>('/admin/audit-logs?limit=15', true),
        ]);
        if (cancelled) return;
        setStats(s);
        setIntegrations(i.items || []);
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

  function retry() {
    setMsg(null);
    setError(null);
    setReload((n) => n + 1);
  }

  async function toggleIntegration(integ: Integration) {
    setMsg(null);
    try {
      const updated = await apiPatch<Integration>(`/integrations/${integ.id}`, {
        isActive: !integ.isActive,
      });
      setIntegrations((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setMsg(`${updated.label} → ${updated.isActive ? 'enabled' : 'disabled'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  async function testIntegration(integ: Integration) {
    setMsg(null);
    try {
      const res = await apiPatch<{ ok: boolean; reason?: string }>(
        `/integrations/${integ.id}/test`,
        {},
      );
      setMsg(`${integ.provider}: ${res.ok ? 'OK' : res.reason || 'not ready'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test failed');
    }
  }

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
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
        <p className="mt-3 text-sm text-muted">
          Your roles: {user.roles.join(', ') || 'none'}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 rounded-full border border-line px-6 py-3 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Administration</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Platform overview
      </h1>

      {error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-5 py-4">
          <p className="text-sm font-semibold text-danger">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-full border border-danger/40 px-4 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10"
          >
            Retry
          </button>
        </div>
      ) : null}
      {msg ? <p className="mt-6 text-sm font-semibold text-brand">{msg}</p> : null}

      {loading && !error ? <AdminSkeleton /> : null}

      {stats && !loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Users" value={stats.users} />
          <Stat label="Bookings" value={stats.bookingsTotal} />
          <Stat label="Captured revenue" value={money(stats.capturedRevenue)} />
          <Stat label="Open tickets" value={stats.openTickets} />
          <Stat label="Active services" value={stats.services} />
          <Stat label="Spaces" value={stats.spaces} />
          <Stat label="Orders" value={stats.orders} />
          <Stat label="Active events" value={stats.activeEvents} />
        </div>
      ) : null}

      <section className="mt-12">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Integrations
        </h2>
        <p className="mt-1 text-sm text-muted">
          Credentials are never shown. Live provider tests report honestly when not configured.
        </p>
        <div className="mt-4 space-y-2">
          {integrations.map((i) => (
            <div
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4 shadow-card"
            >
              <div>
                <p className="text-sm font-semibold text-ink">{i.label}</p>
                <p className="text-xs text-muted">
                  {i.provider} · {i.hasCredentials ? 'credentials stored' : 'no credentials'}
                  {i.isActive ? ' · active' : ' · disabled'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => testIntegration(i)}
                  className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
                >
                  Test
                </button>
                <button
                  type="button"
                  onClick={() => toggleIntegration(i)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    i.isActive
                      ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                      : 'bg-brand text-white hover:bg-brand-dark'
                  }`}
                >
                  {i.isActive ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
          {integrations.length === 0 && !loading ? (
            <p className="text-sm text-muted">No integrations seeded.</p>
          ) : null}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">Audit log</h2>
        <div className="mt-4 space-y-2">
          {logs.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
            >
              <div>
                <span className="font-semibold text-brand">{l.action}</span>{' '}
                <span className="text-muted">
                  {l.entity}
                  {l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ''}
                </span>
              </div>
              <div className="text-xs text-muted">
                {l.actor?.name || 'system'} · {new Date(l.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
          {logs.length === 0 && !loading ? (
            <p className="text-sm text-muted">No audit entries.</p>
          ) : null}
        </div>
      </section>
    </main>
  );
}

function AdminSkeleton() {
  return (
    <div className="mt-8 space-y-8" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-line bg-surface p-5">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton mt-3 h-7 w-28 rounded" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="skeleton h-16 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-ink">{value}</p>
    </div>
  );
}
