'use client';

import { useState } from 'react';
import { apiPatch, apiPost } from '@/lib/api-client';
import { money, pluralize } from '@/lib/format';
import { formatSpaceRate } from '@/components/SpaceCard';
import type {
  AdminBooking,
  AdminOrder,
  AdminService,
  AdminSpace,
  AdminTicket,
  AdminUser,
  ServiceCategory,
} from './types';

type Feedback = {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefresh: () => void;
};

const BOOKING_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: ['REFUNDED'],
};

const ACTION_LABELS: Record<string, string> = {
  CONFIRMED: 'Confirm',
  IN_PROGRESS: 'Start Job',
  COMPLETED: 'Complete',
  CANCELLED: 'Cancel',
  REFUNDED: 'Refund',
  PLACED: 'Place Order',
  PAID: 'Mark Paid',
  FULFILLING: 'Start Fulfilling',
};

const ORDER_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['PLACED'],
  PLACED: ['PAID', 'CANCELLED'],
  PAID: ['FULFILLING', 'REFUNDED'],
  FULFILLING: ['COMPLETED', 'REFUNDED'],
  COMPLETED: ['REFUNDED'],
};

const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'];
const TICKET_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

const BADGE_CLASS =
  'inline-flex items-center rounded-full border border-line bg-cloud px-2.5 py-0.5 text-[11px] font-bold text-ink-soft';

const INPUT_CLASS =
  'w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand';

export function BookingsPanel({
  bookings,
  onSuccess,
  onError,
  onRefresh,
}: { bookings: AdminBooking[] } & Feedback) {
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible =
    filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  async function updateStatus(id: string, status: string) {
    setBusyId(id);
    try {
      await apiPatch(`/bookings/${id}/status`, { status });
      onSuccess(`Booking updated → ${status}`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update booking');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                filter === s
                  ? 'bg-brand text-white'
                  : 'border border-line bg-surface text-ink-soft hover:border-brand hover:text-brand'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-muted">
          {visible.length} {visible.length === 1 ? 'booking' : 'bookings'}
        </span>
      </div>

      <div className="space-y-2.5">
        {visible.map((b) => {
          const next = BOOKING_TRANSITIONS[b.status] || [];
          return (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-ink">
                    {b.service?.title || 'Service Booking'}
                  </p>
                  <span className={BADGE_CLASS}>{b.status}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {b.customer?.name || 'Customer'} ({b.customer?.email || '—'}) ·{' '}
                  {new Date(b.slotStart).toLocaleString()} · {money(Number(b.quotedTotal))}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">{b.address}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {next.map((target) => (
                  <button
                    key={target}
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => updateStatus(b.id, target)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                      target === 'CANCELLED' || target === 'REFUNDED'
                        ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                        : 'bg-brand text-white hover:bg-brand-dark'
                    }`}
                  >
                    {ACTION_LABELS[target] || target}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {visible.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
            No bookings match this filter.
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function UsersPanel({
  users,
  currentUserId,
  onSuccess,
  onError,
  onRefresh,
}: { users: AdminUser[]; currentUserId?: string } & Feedback) {
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = search.trim().toLowerCase();
  const visible = q
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.roles.some((r) => r.toLowerCase().includes(q)),
      )
    : users;

  async function toggleActive(u: AdminUser) {
    setBusyId(u.id);
    try {
      await apiPatch(`/users/${u.id}`, { isActive: !u.isActive });
      onSuccess(`${u.name} → ${!u.isActive ? 'activated' : 'suspended'}`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update user');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users by name, email, or role…"
          className={`${INPUT_CLASS} max-w-sm`}
        />
        <span className="text-xs font-semibold text-muted">
          {visible.length} {visible.length === 1 ? 'user' : 'users'}
        </span>
      </div>

      <div className="space-y-2.5">
        {visible.map((u) => (
          <div
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-ink">{u.name}</p>
                {u.roles.map((r) => (
                  <span
                    key={r}
                    className="rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[10px] font-extrabold text-brand"
                  >
                    {r}
                  </span>
                ))}
                <span className={BADGE_CLASS}>{u.isActive ? 'Active' : 'Suspended'}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {u.email} · Joined {new Date(u.createdAt).toLocaleDateString()}
                {u.lastLoginAt ? ` · Last login ${new Date(u.lastLoginAt).toLocaleDateString()}` : ''}
              </p>
            </div>
            {u.id === currentUserId ? (
              <span className="rounded-full border border-brand-line bg-brand-soft px-3.5 py-1.5 text-xs font-bold text-brand">
                You
              </span>
            ) : (
              <button
                type="button"
                disabled={busyId === u.id}
                onClick={() => toggleActive(u)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                  u.isActive
                    ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                    : 'bg-brand text-white hover:bg-brand-dark'
                }`}
              >
                {u.isActive ? 'Suspend' : 'Activate'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServicesPanel({
  services,
  categories,
  onSuccess,
  onError,
  onRefresh,
}: { services: AdminService[]; categories: ServiceCategory[] } & Feedback) {
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('499');
  const [categoryId, setCategoryId] = useState('');
  const [saving, setSaving] = useState(false);

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/services', {
        title,
        description,
        basePrice,
        ...(categoryId ? { categoryId } : {}),
      });
      setTitle('');
      setDescription('');
      setCreating(false);
      onSuccess(`Created service "${title}"`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create service');
    } finally {
      setSaving(false);
    }
  }

  async function toggleField(s: AdminService, field: 'isActive' | 'isFeatured') {
    try {
      await apiPatch(`/services/${s.id}`, { [field]: !s[field] });
      onSuccess(`${s.title} updated`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  const q = search.trim().toLowerCase();
  const visibleServices = q
    ? services.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.category?.name?.toLowerCase().includes(q),
      )
    : services;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search active services…"
            className={`${INPUT_CLASS} w-64`}
          />
          <p className="text-xs font-semibold text-muted">
            {visibleServices.length} {visibleServices.length === 1 ? 'service' : 'services'} shown
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          {creating ? 'Close form' : '+ Add service'}
        </button>
      </div>

      {creating ? (
        <form
          onSubmit={createService}
          className="grid gap-3 rounded-2xl border border-line bg-mist p-5 sm:grid-cols-2"
        >
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Service title (e.g. Deep Sofa Cleaning)"
            className={INPUT_CLASS}
          />
          <input
            required
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            placeholder="Base price (INR)"
            className={INPUT_CLASS}
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Select category (optional)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (min 10 chars)"
            className={INPUT_CLASS}
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
            >
              {saving ? 'Creating…' : 'Create service'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {visibleServices.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-ink">{s.title}</p>
                {s.category?.name ? <span className={BADGE_CLASS}>{s.category.name}</span> : null}
                {s.isFeatured ? (
                  <span className="rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[10px] font-extrabold text-brand">
                    Featured
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted">
                {money(Number(s.basePrice))} · {s.durationMinutes} min ·{' '}
                {s.provider?.displayName || 'NeedSpire Pro'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleField(s, 'isFeatured')}
                className="rounded-full border border-line px-3.5 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
              >
                {s.isFeatured ? 'Unfeature' : 'Feature'}
              </button>
              <button
                type="button"
                onClick={() => toggleField(s, 'isActive')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  s.isActive
                    ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                    : 'bg-brand text-white hover:bg-brand-dark'
                }`}
              >
                {s.isActive ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SpacesPanel({
  spaces,
  onSuccess,
  onError,
  onRefresh,
}: { spaces: AdminSpace[] } & Feedback) {
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [capacity, setCapacity] = useState('25');
  const [hourlyRate, setHourlyRate] = useState('1500');

  async function createSpace(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiPost('/spaces', {
        title,
        description,
        address,
        city,
        capacity: Number(capacity),
        hourlyRate: Number(hourlyRate),
      });
      setTitle('');
      setDescription('');
      setAddress('');
      setCreating(false);
      onSuccess(`Created space "${title}"`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create space');
    }
  }

  async function toggleSpace(sp: AdminSpace) {
    try {
      await apiPatch(`/spaces/${sp.id}`, { isActive: !sp.isActive });
      onSuccess(`${sp.title} → ${!sp.isActive ? 'active' : 'disabled'}`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  const q = search.trim().toLowerCase();
  const visibleSpaces = q
    ? spaces.filter(
        (sp) =>
          sp.title.toLowerCase().includes(q) ||
          sp.city.toLowerCase().includes(q) ||
          sp.address.toLowerCase().includes(q),
      )
    : spaces;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search spaces by name or city…"
            className={`${INPUT_CLASS} w-64`}
          />
          <p className="text-xs font-semibold text-muted">
            {pluralize(visibleSpaces.length, 'space')} configured
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          {creating ? 'Close form' : '+ Add space'}
        </button>
      </div>

      {creating ? (
        <form
          onSubmit={createSpace}
          className="grid gap-3 rounded-2xl border border-line bg-mist p-5 sm:grid-cols-2"
        >
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Space name"
            className={INPUT_CLASS}
          />
          <input
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className={INPUT_CLASS}
          />
          <input
            required
            minLength={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street address"
            className={INPUT_CLASS}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Capacity"
              className={INPUT_CLASS}
            />
            <input
              required
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="Hourly rate"
              className={INPUT_CLASS}
            />
          </div>
          <input
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (min 10 chars)"
            className={`${INPUT_CLASS} sm:col-span-2`}
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
            >
              Create space
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {visibleSpaces.map((sp) => (
          <div
            key={sp.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-ink">{sp.title}</p>
                <span className={BADGE_CLASS}>{sp.isActive ? 'Active' : 'Disabled'}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {sp.city} · Capacity {sp.capacity} ·{' '}
                {sp.hourlyRate
                  ? `${formatSpaceRate(Number(sp.hourlyRate), sp.currency || 'INR')}/hr`
                  : 'Custom rate'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleSpace(sp)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                sp.isActive
                  ? 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15'
                  : 'bg-brand text-white hover:bg-brand-dark'
              }`}
            >
              {sp.isActive ? 'Disable' : 'Enable'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OrdersPanel({
  orders,
  onSuccess,
  onError,
  onRefresh,
}: { orders: AdminOrder[] } & Feedback) {
  async function updateOrderStatus(id: string, status: string) {
    try {
      await apiPatch(`/orders/${id}/status`, { status });
      onSuccess(`Order updated → ${status}`);
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update order');
    }
  }

  return (
    <div className="space-y-2.5">
      {orders.map((o) => {
        const next = ORDER_TRANSITIONS[o.status] || [];
        return (
          <div
            key={o.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-ink">{o.number}</p>
                <span className={BADGE_CLASS}>{o.status}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {o.customer?.name || 'Customer'} · {money(Number(o.totalAmount))} ·{' '}
                {new Date(o.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {next.map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => updateOrderStatus(o.id, target)}
                  className="rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-dark"
                >
                  {target}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
          No orders yet.
        </p>
      ) : null}
    </div>
  );
}

export function TicketsPanel({
  tickets,
  onSuccess,
  onError,
  onRefresh,
}: { tickets: AdminTicket[] } & Feedback) {
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  async function updateTicket(id: string, data: { status?: string; priority?: string }) {
    try {
      await apiPatch(`/tickets/${id}`, data);
      onSuccess('Ticket updated');
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update ticket');
    }
  }

  async function sendReply(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await apiPost(`/tickets/${id}/messages`, { body: replyText.trim() });
      setReplyText('');
      setReplyId(null);
      onSuccess('Reply sent to customer');
      onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to send reply');
    }
  }

  return (
    <div className="space-y-2.5">
      {tickets.map((t) => (
        <div key={t.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-brand">{t.ticketNumber}</span>
                <p className="text-sm font-bold text-ink">{t.subject}</p>
              </div>
              <p className="mt-1 text-xs text-muted">
                {t.customer?.name || 'Customer'} ({t.customer?.email || '—'}) ·{' '}
                {new Date(t.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={t.priority}
                onChange={(e) => updateTicket(t.id, { priority: e.target.value })}
                aria-label="Ticket priority"
                className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-ink"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={t.status}
                onChange={(e) => updateTicket(t.id, { status: e.target.value })}
                aria-label="Ticket status"
                className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-ink"
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setReplyId((cur) => (cur === t.id ? null : t.id))}
                className="rounded-full border border-line px-3.5 py-1 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
              >
                Reply
              </button>
            </div>
          </div>

          {replyId === t.id ? (
            <form onSubmit={(e) => sendReply(e, t.id)} className="mt-3 flex gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a support reply…"
                className={INPUT_CLASS}
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                Send
              </button>
            </form>
          ) : null}
        </div>
      ))}
      {tickets.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
          No support tickets found.
        </p>
      ) : null}
    </div>
  );
}
