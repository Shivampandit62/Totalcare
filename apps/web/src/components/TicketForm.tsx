'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiPost } from '@/lib/api-client';

const CATEGORIES = [
  { value: 'booking', label: 'Booking' },
  { value: 'payment', label: 'Payment' },
  { value: 'account', label: 'Account' },
  { value: 'service', label: 'Service' },
  { value: 'other', label: 'Other' },
];

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';

type Props = {
  initialSubject?: string;
};

export function TicketForm({ initialSubject }: Props) {
  const { user, ready } = useAuth();
  const [subject, setSubject] = useState(initialSubject ?? '');
  const [category, setCategory] = useState('booking');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ ticketNumber: string } | null>(null);

  const loginHref = initialSubject
    ? `/login?next=${encodeURIComponent(`/support?subject=${encodeURIComponent(initialSubject)}`)}`
    : '/login?next=/support';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const t = await apiPost<{ ticketNumber: string }>('/tickets', {
        subject,
        category,
        body,
      });
      setCreated(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit the ticket');
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <div className="text-sm text-muted">Checking session…</div>;

  if (created) {
    return (
      <div className="rounded-2xl border border-success/30 bg-success/10 p-6">
        <p className="text-sm font-bold text-success">Ticket created</p>
        <p className="mt-2 text-sm text-ink-soft">
          Reference <span className="font-bold text-brand">{created.ticketNumber}</span> — track
          replies in your dashboard.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Open dashboard
        </Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-sm text-muted">Log in to open a support ticket.</p>
        <Link
          href={loginHref}
          className="mt-4 inline-block rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-surface p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-brand">Open a ticket</p>
      <label className="mt-4 block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">Subject</span>
        <input
          required
          minLength={3}
          maxLength={200}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className={INPUT}
          placeholder="Brief summary"
        />
      </label>
      <label className="mt-3 block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">Category</span>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={INPUT}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">Message</span>
        <textarea
          required
          minLength={3}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className={INPUT}
          placeholder="Describe the issue…"
        />
      </label>
      {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="mt-4 w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
      >
        {loading ? 'Submitting…' : 'Submit ticket'}
      </button>
    </form>
  );
}
