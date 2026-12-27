'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime, initials, money } from '@/lib/format';

export type AvailabilitySlot = {
  id?: string;
  weekday: number;
  startTime: string;
  endTime: string;
};

export type ProviderProfileData = {
  id: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  yearsExp: number | null;
  verifiedAt: string | null;
  city: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  ratingAvg: number;
  ratingCount: number;
  categoryIds?: string[];
  availability: AvailabilitySlot[];
  _count?: { bookings: number; services: number };
};

export type ProviderReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  createdAt: string;
  author?: { id: string; name: string } | null;
  service?: { id: string; title: string; slug: string } | null;
};

export type ProviderNotification = {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

const WEEKDAYS = [
  { day: 1, label: 'Monday' },
  { day: 2, label: 'Tuesday' },
  { day: 3, label: 'Wednesday' },
  { day: 4, label: 'Thursday' },
  { day: 5, label: 'Friday' },
  { day: 6, label: 'Saturday' },
  { day: 0, label: 'Sunday' },
];

const INPUT =
  'mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';
const LABEL = 'text-xs font-bold uppercase tracking-wider text-muted';

export function ScheduleTab({
  initialSlots,
  onSaved,
}: {
  initialSlots: AvailabilitySlot[];
  onSaved: (slots: AvailabilitySlot[]) => void;
}) {
  const [rows, setRows] = useState(() =>
    WEEKDAYS.map((w) => {
      const existing = initialSlots.find((s) => s.weekday === w.day);
      return {
        weekday: w.day,
        label: w.label,
        enabled: !!existing,
        startTime: existing?.startTime || '09:00',
        endTime: existing?.endTime || '19:00',
      };
    }),
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setRows(
      WEEKDAYS.map((w) => {
        const existing = initialSlots.find((s) => s.weekday === w.day);
        return {
          weekday: w.day,
          label: w.label,
          enabled: !!existing,
          startTime: existing?.startTime || '09:00',
          endTime: existing?.endTime || '19:00',
        };
      }),
    );
  }, [initialSlots]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const invalid = rows.find((r) => r.enabled && r.endTime <= r.startTime);
    if (invalid) {
      setSaving(false);
      setMsg({ tone: 'err', text: `${invalid.label}: End time must be after start time.` });
      return;
    }
    try {
      const slots = rows
        .filter((r) => r.enabled)
        .map((r) => ({ weekday: r.weekday, startTime: r.startTime, endTime: r.endTime }));
      const res = await apiPatch<{ items: AvailabilitySlot[] }>(
        '/services/provider/me/availability',
        { slots },
        true,
      );
      onSaved(res.items || slots);
      setMsg({ tone: 'ok', text: 'Weekly schedule saved successfully.' });
    } catch (err) {
      setMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to save schedule',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void save(e)}
      className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Weekly availability</h2>
          <p className="mt-1 text-sm text-muted">
            Set the days and hours when customers can book you.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setRows((prev) =>
              prev.map((r) => ({
                ...r,
                enabled: r.weekday >= 1 && r.weekday <= 6,
                startTime: '09:00',
                endTime: '19:00',
              })),
            )
          }
          className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Preset: Mon–Sat 9–7
        </button>
      </div>

      <div className="mt-5 divide-y divide-line-soft rounded-2xl border border-line">
        {rows.map((row) => (
          <div
            key={row.weekday}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
          >
            <label className="flex min-w-36 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={row.enabled}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((r) =>
                      r.weekday === row.weekday ? { ...r, enabled: e.target.checked } : r,
                    ),
                  )
                }
                className="h-4 w-4 accent-brand"
              />
              <span className={cn('text-sm font-bold', row.enabled ? 'text-ink' : 'text-muted')}>
                {row.label}
              </span>
            </label>

            {row.enabled ? (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={row.startTime}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.weekday === row.weekday ? { ...r, startTime: e.target.value } : r,
                      ),
                    )
                  }
                  className="rounded-xl border border-line bg-mist px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-brand"
                />
                <span className="text-xs font-semibold text-muted">to</span>
                <input
                  type="time"
                  value={row.endTime}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.weekday === row.weekday ? { ...r, endTime: e.target.value } : r,
                      ),
                    )
                  }
                  className="rounded-xl border border-line bg-mist px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-brand"
                />
              </div>
            ) : (
              <span className="rounded-full bg-cloud px-3 py-1 text-[11px] font-bold text-muted">
                Day off
              </span>
            )}
          </div>
        ))}
      </div>

      {msg ? (
        <p
          className={cn(
            'mt-4 rounded-xl border px-4 py-2.5 text-sm font-bold',
            msg.tone === 'ok'
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-danger/30 bg-danger/10 text-danger',
          )}
        >
          {msg.text}
        </p>
      ) : null}

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save schedule'}
        </button>
      </div>
    </form>
  );
}

export function ReviewsTab({
  reviews,
  ratingAvg,
  ratingCount,
  onChanged,
}: {
  reviews: ProviderReviewItem[];
  ratingAvg: number;
  ratingCount: number;
  onChanged: () => void;
}) {
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replyErr, setReplyErr] = useState<string | null>(null);

  async function submitReply(e: FormEvent, id: string) {
    e.preventDefault();
    if (replyText.trim().length < 2) return;
    setBusyId(id);
    setReplyErr(null);
    try {
      await apiPatch(`/services/provider/me/reviews/${id}/reply`, { reply: replyText.trim() }, true);
      setReplyText('');
      setReplyId(null);
      onChanged();
    } catch (err) {
      setReplyErr(err instanceof Error ? err.message : 'Failed to post reply');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Customer Rating</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink">
            <span className="text-amber-500">★</span>
            {ratingCount > 0 ? ratingAvg.toFixed(1) : 'New'}
            <span className="text-sm font-semibold text-muted">
              ({ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'})
            </span>
          </p>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          Completed jobs with strong feedback help you rank higher in nearby customer searches. Reply politely to build trust.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-16 text-center">
          <p className="text-base font-extrabold text-ink">No reviews yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Once customers complete bookings with you and leave feedback, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-ink">
                    {rev.author?.name || 'Verified Customer'}
                  </p>
                  {rev.service?.title ? (
                    <p className="text-xs font-semibold text-muted">{rev.service.title}</p>
                  ) : null}
                </div>
                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-500">
                  {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))} ({rev.rating}/5)
                </span>
              </div>
              {rev.comment ? (
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{rev.comment}</p>
              ) : null}
              {rev.reply ? (
                <p className="mt-3 border-l-2 border-brand pl-3 text-xs text-muted">
                  <span className="font-bold text-ink">Your reply:</span> {rev.reply}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
                <p className="text-[11px] text-muted">{formatDate(rev.createdAt)}</p>
                <button
                  type="button"
                  onClick={() => {
                    setReplyId((cur) => (cur === rev.id ? null : rev.id));
                    setReplyText(rev.reply || '');
                    setReplyErr(null);
                  }}
                  className="text-xs font-bold text-brand transition hover:underline"
                >
                  {rev.reply ? 'Edit reply' : 'Reply'}
                </button>
              </div>
              {replyId === rev.id ? (
                <form onSubmit={(e) => void submitReply(e, rev.id)} className="mt-3 space-y-2">
                  <textarea
                    rows={2}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a helpful reply to your customer…"
                    className={INPUT}
                  />
                  {replyErr ? <p className="text-xs font-bold text-danger">{replyErr}</p> : null}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReplyId(null)}
                      className="rounded-full border border-line px-3.5 py-1.5 text-xs font-bold text-ink-soft"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === rev.id}
                      className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {busyId === rev.id ? 'Posting…' : 'Post reply'}
                    </button>
                  </div>
                </form>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export type EarningsBooking = {
  id: string;
  status: string;
  slotStart: string;
  quotedTotal: string | number;
  customer?: { name: string; email: string } | null;
  service?: { title: string } | null;
  payment?: { status: string; amount: string | number } | null;
};

export function EarningsTab({ bookings }: { bookings: EarningsBooking[] }) {
  const completed = bookings.filter((b) => b.status === 'COMPLETED');
  const pipeline = bookings.filter(
    (b) => b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS',
  );
  const cancelled = bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'REFUNDED');

  const totalEarned = completed.reduce((s, b) => s + (Number(b.quotedTotal) || 0), 0);
  const pipelineValue = pipeline.reduce((s, b) => s + (Number(b.quotedTotal) || 0), 0);
  const lostValue = cancelled.reduce((s, b) => s + (Number(b.quotedTotal) || 0), 0);
  const avgJob = completed.length > 0 ? Math.round(totalEarned / completed.length) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-success/30 bg-success/10 p-5 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-success">Completed Earnings</p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink">{money(totalEarned)}</p>
          <p className="mt-0.5 text-xs text-muted">{completed.length} completed jobs</p>
        </div>
        <div className="rounded-2xl border border-brand-line bg-brand-soft p-5 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Expected Pipeline</p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink">{money(pipelineValue)}</p>
          <p className="mt-0.5 text-xs text-muted">{pipeline.length} upcoming/pending</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Avg Job Value</p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink">{money(avgJob)}</p>
          <p className="mt-0.5 text-xs text-muted">Per completed booking</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Cancelled Value</p>
          <p className="mt-1.5 text-2xl font-extrabold text-ink">{money(lostValue)}</p>
          <p className="mt-0.5 text-xs text-muted">{cancelled.length} cancelled/refunded</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-extrabold text-ink">Booking &amp; Payout Ledger</h2>
          <p className="mt-0.5 text-xs text-muted">
            Full history of job amounts and payment status across your account.
          </p>
        </div>
        {bookings.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">
            No bookings yet — completed jobs will appear here with payout amounts.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-mist text-xs font-extrabold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Job Status</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {bookings.map((b) => (
                  <tr key={b.id} className="transition hover:bg-mist/60">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">
                      {formatDate(b.slotStart)}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-ink">
                      {b.service?.title || 'Service'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-soft">
                      {b.customer?.name || 'Customer'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full border border-line bg-cloud px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-ink-soft">
                        {b.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">
                      {b.payment?.status ? b.payment.status.replace(/_/g, ' ') : 'Pay on service'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-extrabold text-ink">
                      {money(Number(b.quotedTotal) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

type SelectableCategory = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
};

export function ProfileTab({
  profile,
  email,
  onUpdated,
  onLogout,
}: {
  profile: ProviderProfileData | null;
  email?: string;
  onUpdated: (p: ProviderProfileData) => void;
  onLogout?: () => void;
}) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [yearsExp, setYearsExp] = useState(profile?.yearsExp != null ? String(profile.yearsExp) : '');
  const [city, setCity] = useState(profile?.city || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [categoryIds, setCategoryIds] = useState<string[]>(profile?.categoryIds || []);
  const [allCategories, setAllCategories] = useState<SelectableCategory[]>([]);
  const [catSearch, setCatSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ items: SelectableCategory[] }>('/services/categories')
      .then((res) => {
        if (!cancelled) setAllCategories(res.items || []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setHeadline(profile.headline || '');
    setBio(profile.bio || '');
    setYearsExp(profile.yearsExp != null ? String(profile.yearsExp) : '');
    setCity(profile.city || '');
    setAddress(profile.address || '');
    setCategoryIds(profile.categoryIds || []);
  }, [profile]);

  function toggleCategory(id: string) {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      setMsg({ tone: 'err', text: 'Display name must be at least 2 characters.' });
      return;
    }
    if (categoryIds.length === 0) {
      setMsg({ tone: 'err', text: 'Select at least one service category so customers can find you.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const updated = await apiPatch<ProviderProfileData>(
        '/services/provider/me',
        {
          displayName: displayName.trim(),
          headline: headline.trim(),
          bio: bio.trim(),
          ...(yearsExp.trim() !== '' ? { yearsExp: Number(yearsExp) } : {}),
          city: city.trim(),
          address: address.trim(),
          categoryIds,
        },
        true,
      );
      onUpdated(updated);
      setMsg({ tone: 'ok', text: 'Provider profile & categories updated successfully.' });
    } catch (err) {
      setMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to update profile',
      });
    } finally {
      setSaving(false);
    }
  }

  const mainCategories = allCategories.filter((c) => !c.parentId);
  const subCategories = allCategories.filter((c) => !!c.parentId);
  const q = catSearch.trim().toLowerCase();
  const shownMains = q
    ? mainCategories.filter((c) => c.name.toLowerCase().includes(q))
    : mainCategories;
  const shownSubs = q
    ? subCategories.filter((c) => c.name.toLowerCase().includes(q))
    : subCategories;
  const selectedObjects = categoryIds
    .map((id) => allCategories.find((c) => c.id === id))
    .filter((c): c is SelectableCategory => Boolean(c));

  return (
    <div className="grid gap-6 xl:grid-cols-[0.88fr_1.42fr]">
      {/* Left: Live Customer Preview Card */}
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          <div className="h-24 bg-gradient-to-r from-brand via-brand-dark to-brand-deep" />
          <div className="px-5 pb-6">
            <div className="-mt-10 flex items-end justify-between gap-3">
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-brand text-xl font-extrabold text-white shadow-raised">
                {initials(displayName || profile?.displayName || 'Pro')}
              </span>
              <span
                className={cn(
                  'rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase',
                  profile?.verifiedAt
                    ? 'border-success/30 bg-success/10 text-success'
                    : 'border-warning/30 bg-warning/10 text-warning',
                )}
              >
                {profile?.verifiedAt ? '✓ Verified' : 'Pending Review'}
              </span>
            </div>

            <p className="mt-4 text-[10px] font-extrabold uppercase tracking-wider text-brand">
              Live Customer Preview
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-ink">
              {displayName || 'Your Name'}
            </h3>
            <p className="mt-0.5 text-sm text-ink-soft">
              {headline || 'Add a headline describing your specialty'}
            </p>
            <p className="mt-2 text-xs text-muted">
              {address || city || 'Service area'} · {yearsExp || 0} yrs exp ·{' '}
              <span className="font-bold text-amber-500">
                ★ {profile && profile.ratingCount > 0 ? profile.ratingAvg.toFixed(1) : 'New'}
              </span>
            </p>

            {selectedObjects.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {selectedObjects.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-warning/10 px-3 py-2 text-xs font-semibold text-warning">
                No categories selected yet — pick at least one to appear in search results.
              </p>
            )}

            {bio ? (
              <p className="mt-4 border-t border-line-soft pt-3 text-xs leading-relaxed text-muted">
                {bio}
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Account</p>
          <p className="mt-1 text-sm font-bold text-ink">{email || '—'}</p>
          <p className="mt-1 text-xs text-muted">
            Only customers searching your selected categories can see and book you.
          </p>
          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="mt-4 w-full rounded-full border border-danger/35 px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger/10"
            >
              Log out
            </button>
          ) : null}
        </section>
      </div>

      {/* Right: Full Profile + Service Categories Picker */}
      <form
        onSubmit={(e) => void save(e)}
        className="space-y-6 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8"
      >
        <div className="border-b border-line-soft pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Profile Settings</p>
          <h2 className="mt-1 text-xl font-extrabold text-ink">Edit Public Profile &amp; Trade</h2>
          <p className="mt-1 text-xs text-muted">
            Customers see this information when selecting a nearby professional.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={LABEL}>Display Name</span>
            <input
              required
              className={INPUT}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your professional name"
            />
          </label>
          <label className="block">
            <span className={LABEL}>Years of Experience</span>
            <input
              type="number"
              min={0}
              max={60}
              className={INPUT}
              value={yearsExp}
              onChange={(e) => setYearsExp(e.target.value)}
              placeholder="3"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={LABEL}>Headline / Specialty</span>
            <input
              className={INPUT}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Certified Salon, Grooming & Styling Specialist"
            />
          </label>
          <label className="block">
            <span className={LABEL}>City</span>
            <input
              className={INPUT}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
            />
          </label>
          <label className="block">
            <span className={LABEL}>Service Area / Base Address</span>
            <input
              className={INPUT}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Andheri West, Mumbai"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={LABEL}>About / Bio</span>
            <textarea
              rows={3}
              className={INPUT}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share your skills, certifications, and why customers trust your work."
            />
          </label>
        </div>

        {/* Service Categories Multi-Select */}
        <div className="rounded-2xl border border-line bg-mist/60 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-brand">
                Service Categories * ({categoryIds.length} selected)
              </p>
              <p className="mt-0.5 text-xs text-muted">
                You will ONLY appear to customers booking services in your selected categories.
              </p>
            </div>
            <input
              type="search"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Filter categories…"
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Main Categories
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {shownMains.map((c) => {
                const active = categoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCategory(c.id)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
                      active
                        ? 'border-brand bg-brand text-white shadow-card'
                        : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
                    )}
                  >
                    {active ? '✓ ' : '+ '}
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {shownSubs.length > 0 ? (
            <div className="mt-4 border-t border-line-soft pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Specialties (Optional)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {shownSubs.map((c) => {
                  const active = categoryIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCategory(c.id)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-[11px] font-bold transition',
                        active
                          ? 'border-brand bg-brand-soft text-brand'
                          : 'border-line bg-surface text-muted hover:border-brand hover:text-ink',
                      )}
                    >
                      {active ? '✓ ' : '+ '}
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {msg ? (
          <p
            className={cn(
              'rounded-xl border px-4 py-3 text-sm font-bold',
              msg.tone === 'ok'
                ? 'border-success/30 bg-success/10 text-success'
                : 'border-danger/30 bg-danger/10 text-danger',
            )}
          >
            {msg.text}
          </p>
        ) : null}

        <div className="flex justify-end border-t border-line-soft pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-brand px-7 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save profile & categories'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function NotificationsTab({
  notifications,
  onChanged,
}: {
  notifications: ProviderNotification[];
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const unread = notifications.filter((n) => !n.readAt).length;

  async function markRead(id: string) {
    setBusy(id);
    try {
      await apiPatch(`/notifications/${id}/read`, {}, true);
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  async function markAll() {
    setBusy('all');
    try {
      await apiPost('/notifications/read-all', {}, true);
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">
          {unread} unread {unread === 1 ? 'notification' : 'notifications'}
        </p>
        {unread > 0 ? (
          <button
            type="button"
            disabled={busy === 'all'}
            onClick={() => void markAll()}
            className="rounded-full border border-line px-4 py-1.5 text-xs font-bold text-ink transition hover:border-brand hover:text-brand disabled:opacity-50"
          >
            Mark all read
          </button>
        ) : null}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-mist px-6 py-14 text-center">
          <p className="text-base font-extrabold text-ink">All caught up</p>
          <p className="mt-2 text-sm text-muted">
            New booking requests and status alerts will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 shadow-card',
                n.readAt
                  ? 'border-line bg-surface'
                  : 'border-brand-line bg-brand-soft/60',
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {!n.readAt ? (
                    <span className="h-2 w-2 rounded-full bg-brand" aria-hidden />
                  ) : null}
                  <p className="text-sm font-extrabold text-ink">{n.title}</p>
                </div>
                <p className="mt-1 text-sm text-ink-soft">{n.body}</p>
                <p className="mt-1 text-[11px] text-muted">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.readAt ? (
                <button
                  type="button"
                  disabled={busy === n.id}
                  onClick={() => void markRead(n.id)}
                  className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-bold text-ink transition hover:border-brand hover:text-brand"
                >
                  Mark read
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
