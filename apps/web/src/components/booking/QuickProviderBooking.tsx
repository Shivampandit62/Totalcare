'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiGet, apiPost, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { SortMenu } from '@/components/SortMenu';
import { formatDate, formatDuration, initials, money } from '@/lib/format';
import { buildSlotEnd, buildSlotStart, TIME_SLOTS, todayIso } from './slots';

type ProviderReview = {
  id: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  createdAt: string;
  authorName: string;
};

export type NearbyProvider = {
  id: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  yearsExp: number | null;
  verified: boolean;
  city: string | null;
  address: string | null;
  ratingAvg: number;
  ratingCount: number;
  completedJobs: number;
  servicesCount: number;
  avatarUrl: string | null;
  distanceKm: number;
  categories?: { id: string; name: string; slug: string }[];
  reviews: ProviderReview[];
};

type ProvidersResponse = {
  radiusKm: number;
  center: { lat: number; lng: number };
  category?: { id: string; name: string; slug: string } | null;
  providers: NearbyProvider[];
};

export type QuickProviderBookingProps = {
  serviceId: string;
  serviceTitle: string;
  basePrice: number;
  priceUnit?: string;
  slug?: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  image?: string;
  durationMinutes?: number | null;
  ratingAvg?: number;
  ratingCount?: number;
};

type SortKey = 'distance' | 'rating';

export function QuickProviderBooking({
  serviceId,
  serviceTitle,
  basePrice,
  priceUnit = 'visit',
  slug,
  durationMinutes = null,
}: QuickProviderBookingProps) {
  const { user, ready } = useAuth();

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [usingGps, setUsingGps] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [matchedCategoryName, setMatchedCategoryName] = useState<string | null>(null);
  const [providers, setProviders] = useState<NearbyProvider[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>('distance');

  // Modals
  const [detailProvider, setDetailProvider] = useState<NearbyProvider | null>(null);
  const [bookProvider, setBookProvider] = useState<NearbyProvider | null>(null);

  // Quick booking form state
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    id: string;
    providerName: string;
    slotLabel: string;
  } | null>(null);

  useEffect(() => {
    setDate(todayIso());
  }, []);

  const loadProviders = useCallback(
    async (c?: { lat: number; lng: number } | null) => {
      setLoading(true);
      setError(null);
      try {
        const qs = c ? `?lat=${c.lat}&lng=${c.lng}` : '';
        const res = await apiGet<ProvidersResponse>(
          `/services/${encodeURIComponent(serviceId)}/providers${qs}`,
        );
        setRadiusKm(res.radiusKm);
        setMatchedCategoryName(res.category?.name ?? null);
        setProviders(res.providers || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load nearby professionals');
      } finally {
        setLoading(false);
      }
    },
    [serviceId],
  );

  useEffect(() => {
    void loadProviders(coords);
  }, [loadProviders, coords]);

  const sortedProviders = useMemo(() => {
    const list = [...providers];
    if (sortBy === 'rating') {
      return list.sort((a, b) => b.ratingAvg - a.ratingAvg || a.distanceKm - b.distanceKm);
    }
    return list.sort((a, b) => a.distanceKm - b.distanceKm || b.ratingAvg - a.ratingAvg);
  }, [providers, sortBy]);

  function detectGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNote('GPS not available in this browser');
      return;
    }
    setUsingGps(true);
    setGpsNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsingGps(false);
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsNote('Distances updated using your live GPS location');
      },
      () => {
        setUsingGps(false);
        setGpsNote('Location permission denied — showing default area');
      },
      { timeout: 8000 },
    );
  }

  function openBookModal(p: NearbyProvider) {
    setDetailProvider(null);
    setBookError(null);
    setConfirmed(null);
    setBookProvider(p);
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookProvider || !user || submitting) return;
    setBookError(null);

    if (!date) {
      setBookError('Please select a date');
      return;
    }
    if (!time) {
      setBookError('Please select a time slot');
      return;
    }
    if (address.trim().length < 5) {
      setBookError('Please enter your complete service address');
      return;
    }

    const start = buildSlotStart(date, time);
    if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
      setBookError('That time slot has already passed — please pick a later slot or tomorrow');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiPost<{ id: string }>('/bookings', {
        serviceId,
        providerProfileId: bookProvider.id,
        slotStart: start.toISOString(),
        slotEnd: buildSlotEnd(date, time, durationMinutes).toISOString(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        quantity: 1,
      });

      setConfirmed({
        id: created.id,
        providerName: bookProvider.displayName,
        slotLabel: `${formatDate(new Date(`${date}T00:00:00`))} at ${time}`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setBookError('Please log in again to complete this booking.');
      } else {
        setBookError(err instanceof Error ? err.message : 'Could not place booking');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const loginHref = `/login?next=/services/${slug ?? serviceId}#booking`;
  const slots = TIME_SLOTS;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-soft px-3 py-1 font-bold text-brand">
            Within {radiusKm} km
          </span>
          <span className="font-semibold">
            {loading ? 'Finding professionals…' : `${sortedProviders.length} professionals available`}
          </span>
          {gpsNote ? <span className="text-brand font-semibold">· {gpsNote}</span> : null}
        </div>

      <div className="flex flex-wrap items-center gap-2">
        <SortMenu
          size="sm"
          value={sortBy}
          options={[
            { value: 'distance', label: 'Sort: Nearest first' },
            { value: 'rating', label: 'Sort: Highest rated' },
          ]}
          onChange={setSortBy}
          ariaLabel="Sort professionals"
          className="min-w-[11rem]"
        />

          <button
            type="button"
            onClick={detectGps}
            disabled={usingGps}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-3.5 w-3.5 text-brand"
              aria-hidden
            >
              <circle cx="10" cy="10" r="3" />
              <path d="M10 2v3m0 10v3M2 10h3m10 0h3" strokeLinecap="round" />
            </svg>
            {usingGps ? 'Locating…' : 'Use GPS'}
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface p-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-danger">
          {error}
        </div>
      ) : sortedProviders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-sm font-bold text-ink">
            No verified {matchedCategoryName ? `${matchedCategoryName} ` : ''}professionals available within {radiusKm} km
          </p>
          <p className="mt-1 text-xs text-muted">
            Only professionals registered in this exact category are shown here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-mist text-xs font-extrabold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3.5">Service Provider</th>
                  <th className="px-5 py-3.5">Distance</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Rating</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {sortedProviders.map((p) => (
                  <tr key={p.id} className="transition hover:bg-mist/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-white">
                          {initials(p.displayName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-extrabold text-ink">{p.displayName}</p>
                            {p.verified ? (
                              <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold text-success">
                                Verified
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-muted">
                            {p.headline || p.city || 'Verified professional'}
                            {p.yearsExp ? ` · ${p.yearsExp} yrs exp` : ''}
                          </p>
                          {p.categories && p.categories.length > 0 ? (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {p.categories.slice(0, 2).map((c) => (
                                <span
                                  key={c.id}
                                  className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand"
                                >
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-ink-soft">
                      {p.distanceKm} km
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-extrabold text-ink">{money(basePrice)}</span>
                      <span className="text-xs text-muted"> / {priceUnit}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 font-bold text-ink">
                        <span className="text-amber-500">★</span>
                        {p.ratingCount > 0 ? (
                          <>
                            <span>{p.ratingAvg.toFixed(1)}</span>
                            <span className="text-xs font-normal text-muted">({p.ratingCount})</span>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-muted">New</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailProvider(p)}
                          className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openBookModal(p)}
                          className="rounded-full bg-brand px-5 py-2 text-xs font-extrabold text-white shadow-card transition hover:bg-brand-dark"
                        >
                          Book
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="divide-y divide-line-soft md:hidden">
            {sortedProviders.map((p) => (
              <div key={p.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-white">
                      {initials(p.displayName)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink">{p.displayName}</p>
                      <p className="text-xs text-muted">
                        {p.distanceKm} km · <span className="text-amber-500">★</span>{' '}
                        {p.ratingCount > 0 ? `${p.ratingAvg.toFixed(1)} (${p.ratingCount})` : 'New'}
                      </p>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-ink">{money(basePrice)}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailProvider(p)}
                    className="flex-1 rounded-full border border-line bg-surface py-2 text-xs font-bold text-ink-soft"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => openBookModal(p)}
                    className="flex-1 rounded-full bg-brand py-2 text-xs font-extrabold text-white"
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Provider Details Modal */}
      {detailProvider ? (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => setDetailProvider(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailProvider.displayName} details`}
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-line bg-surface p-5 shadow-float sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-base font-extrabold text-white">
                  {initials(detailProvider.displayName)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-ink">
                      {detailProvider.displayName}
                    </h3>
                    {detailProvider.verified ? (
                      <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-extrabold text-success">
                        Verified
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-semibold text-ink-soft">
                    {detailProvider.headline || 'Service Professional'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setDetailProvider(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl border border-line bg-mist p-3">
                <p className="text-base font-extrabold text-ink">
                  <span className="text-amber-500">★</span>{' '}
                  {detailProvider.ratingCount > 0 ? detailProvider.ratingAvg.toFixed(1) : 'New'}
                </p>
                <p className="text-[11px] text-muted">
                  {detailProvider.ratingCount > 0
                    ? `${detailProvider.ratingCount} ratings`
                    : 'No ratings yet'}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-mist p-3">
                <p className="text-base font-extrabold text-ink">
                  {detailProvider.yearsExp ? `${detailProvider.yearsExp}+ yrs` : 'Pro'}
                </p>
                <p className="text-[11px] text-muted">Experience</p>
              </div>
              <div className="rounded-2xl border border-line bg-mist p-3">
                <p className="text-base font-extrabold text-ink">{detailProvider.distanceKm} km</p>
                <p className="text-[11px] text-muted">Distance</p>
              </div>
            </div>

            {detailProvider.bio ? (
              <div className="mt-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-muted">About</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{detailProvider.bio}</p>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span>{detailProvider.completedJobs} jobs completed</span>
              {detailProvider.address ? <span>· {detailProvider.address}</span> : null}
            </div>

            <div className="mt-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-muted">
                Previous Work & Customer Feedback ({detailProvider.reviews.length})
              </p>
              {detailProvider.reviews.length === 0 ? (
                <p className="mt-2 text-xs text-muted">No written reviews yet.</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {detailProvider.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-line-soft bg-mist p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink">{rev.authorName}</span>
                        <span className="font-bold text-amber-500">
                          {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))} ({rev.rating}/5)
                        </span>
                      </div>
                      {rev.comment ? (
                        <p className="mt-1.5 leading-relaxed text-ink-soft">{rev.comment}</p>
                      ) : null}
                      {rev.reply ? (
                        <p className="mt-2 border-l-2 border-brand pl-2.5 text-[11px] text-muted">
                          <span className="font-bold text-ink">Reply:</span> {rev.reply}
                        </p>
                      ) : null}
                      <p className="mt-1.5 text-[10px] text-muted">{formatDate(rev.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              <div>
                <p className="text-xs text-muted">Service price</p>
                <p className="text-lg font-extrabold text-ink">
                  {money(basePrice)}
                  <span className="text-xs font-semibold text-muted"> / {priceUnit}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBookModal(detailProvider)}
                className="rounded-full bg-brand px-6 py-2.5 text-sm font-extrabold text-white shadow-card transition hover:bg-brand-dark"
              >
                Book {detailProvider.displayName.split(' ')[0]}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Quick Book Modal */}
      {bookProvider ? (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => !submitting && setBookProvider(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={confirmed ? 'Booking confirmed' : `Confirm booking with ${bookProvider.displayName}`}
            className="w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-float sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {confirmed ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-2xl font-bold text-success">
                  ✓
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-ink">Order Sent!</h3>
                <p className="mt-2 text-sm text-muted">
                  Your booking for <span className="font-bold text-ink">{serviceTitle}</span> has
                  been sent to <span className="font-bold text-ink">{confirmed.providerName}</span>{' '}
                  for {confirmed.slotLabel}.
                </p>
                <p className="mt-1 text-xs text-muted">Booking ID: {confirmed.id.slice(0, 10)}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Link
                    href="/dashboard?tab=bookings"
                    className="rounded-full bg-brand px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-dark"
                  >
                    View My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setBookProvider(null);
                      setConfirmed(null);
                    }}
                    className="rounded-full border border-line px-5 py-2.5 text-xs font-bold text-ink-soft"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand">
                      Confirm Booking
                    </p>
                    <h3 className="mt-0.5 text-lg font-extrabold text-ink">
                      {bookProvider.displayName}
                    </h3>
                    <p className="text-xs text-muted">
                      {serviceTitle} · {money(basePrice)} / {priceUnit} ·{' '}
                      {formatDuration(durationMinutes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setBookProvider(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted hover:text-ink"
                  >
                    ✕
                  </button>
                </div>

                {!ready ? (
                  <p className="mt-6 text-sm text-muted">Checking session…</p>
                ) : !user ? (
                  <div className="mt-6 rounded-2xl border border-line bg-mist p-5 text-center">
                    <p className="text-sm font-bold text-ink">Sign in to confirm your order</p>
                    <p className="mt-1 text-xs text-muted">
                      Your order will be sent directly to {bookProvider.displayName}.
                    </p>
                    <Link
                      href={loginHref}
                      className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-dark"
                    >
                      Log in to Book
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={submitBooking} className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs font-bold text-ink-soft">Date</span>
                        <input
                          required
                          type="date"
                          min={todayIso()}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold text-ink-soft">Time</span>
                        <select
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
                        >
                          {slots.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-xs font-bold text-ink-soft">Service address</span>
                      <input
                        required
                        minLength={5}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Flat / Building, Street, Area"
                        className="mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none focus:border-brand"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-bold text-ink-soft">Note (optional)</span>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any quick instruction for the provider"
                        className="mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted outline-none focus:border-brand"
                      />
                    </label>

                    {bookError ? (
                      <p className="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-semibold text-danger">
                        {bookError}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={submitting}
                      className={cn(
                        'w-full rounded-full bg-brand py-3 text-sm font-extrabold text-white shadow-card transition hover:bg-brand-dark disabled:opacity-50',
                      )}
                    >
                      {submitting
                        ? 'Sending order…'
                        : `Confirm & Book (${money(basePrice)})`}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
