'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiGet } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDate, initials } from '@/lib/format';
import type { SetState, WizardState } from './types';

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
  reviews: ProviderReview[];
};

type ProvidersResponse = {
  radiusKm: number;
  center: { lat: number; lng: number };
  providers: NearbyProvider[];
};

export function ProviderStep({
  serviceId,
  state,
  set,
}: {
  serviceId: string;
  state: WizardState;
  set: SetState;
}) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [usingGps, setUsingGps] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [providers, setProviders] = useState<NearbyProvider[]>([]);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});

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
        setGpsNote('Updated to your live GPS location');
      },
      () => {
        setUsingGps(false);
        setGpsNote('Location permission denied — showing default area');
      },
      { timeout: 8000 },
    );
  }

  function selectProvider(p: NearbyProvider) {
    set('providerProfileId', p.id);
    set('providerName', p.displayName);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ink sm:text-xl">
            Choose a nearby professional
          </h2>
          <p className="mt-1 text-sm text-muted">
            Verified professionals within{' '}
            <span className="font-bold text-brand">{radiusKm} km</span> of your service area
            (admin-configured range). Compare ratings, experience, and reviews before selecting.
          </p>
        </div>

        <button
          type="button"
          onClick={detectGps}
          disabled={usingGps}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink-soft transition hover:border-brand hover:text-brand disabled:opacity-50"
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
          {usingGps ? 'Locating…' : 'Use my GPS'}
        </button>
      </div>

      {gpsNote ? <p className="text-xs font-semibold text-brand">{gpsNote}</p> : null}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface p-4">
              <div className="skeleton h-5 w-48 rounded" />
              <div className="skeleton mt-2 h-3 w-full rounded" />
              <div className="skeleton mt-2 h-3 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : providers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-mist p-6 text-center">
          <p className="text-sm font-bold text-ink">
            No professionals found within {radiusKm} km
          </p>
          <p className="mt-1 text-xs text-muted">
            Ask an admin to increase the search radius in System Settings or try another address.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {providers.map((p) => {
            const selected = state.providerProfileId === p.id;
            const showReviews = !!expandedReviews[p.id];

            return (
              <div
                key={p.id}
                className={cn(
                  'rounded-2xl border p-4 transition sm:p-5',
                  selected
                    ? 'border-brand bg-brand-soft/40 shadow-card ring-2 ring-brand/15'
                    : 'border-line bg-surface hover:border-brand/50',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-sm font-extrabold text-white shadow-card">
                      {initials(p.displayName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-ink">{p.displayName}</h3>
                        {p.verified ? (
                          <span className="rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-[10px] font-extrabold text-success">
                            Verified
                          </span>
                        ) : null}
                        <span className="rounded-full border border-brand-line bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand">
                          {p.distanceKm} km away
                        </span>
                      </div>
                      {p.headline ? (
                        <p className="mt-0.5 text-xs font-semibold text-ink-soft">{p.headline}</p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1 font-bold text-ink">
                          <span className="text-amber-500">★</span>
                          {p.ratingAvg.toFixed(1)} ({p.ratingCount} reviews)
                        </span>
                        {p.yearsExp ? <span>{p.yearsExp} yrs experience</span> : null}
                        <span>{p.completedJobs} completed jobs</span>
                        {p.address ? <span className="truncate">{p.address}</span> : null}
                      </div>
                      {p.bio ? (
                        <p className="mt-2 text-xs leading-relaxed text-muted">{p.bio}</p>
                      ) : null}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectProvider(p)}
                    className={cn(
                      'shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition',
                      selected
                        ? 'bg-brand text-white shadow-card'
                        : 'border border-line bg-surface text-ink hover:border-brand hover:text-brand',
                    )}
                  >
                    {selected ? '✓ Selected' : 'Select provider'}
                  </button>
                </div>

                {p.reviews.length > 0 ? (
                  <div className="mt-4 border-t border-line-soft pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedReviews((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                      }
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      {showReviews
                        ? `Hide customer reviews (${p.reviews.length})`
                        : `View customer reviews & feedback (${p.reviews.length})`}
                    </button>

                    {showReviews ? (
                      <div className="mt-3 space-y-2.5">
                        {p.reviews.map((rev) => (
                          <div
                            key={rev.id}
                            className="rounded-xl border border-line-soft bg-mist p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-ink">{rev.authorName}</span>
                              <span className="font-bold text-amber-500">
                                {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))} ({rev.rating}/5)
                              </span>
                            </div>
                            {rev.comment ? (
                              <p className="mt-1 leading-relaxed text-ink-soft">{rev.comment}</p>
                            ) : null}
                            {rev.reply ? (
                              <p className="mt-1.5 border-l-2 border-brand pl-2 text-[11px] text-muted">
                                <span className="font-bold text-ink">Provider reply:</span>{' '}
                                {rev.reply}
                              </p>
                            ) : null}
                            <p className="mt-1 text-[10px] text-muted">
                              {formatDate(rev.createdAt)}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
