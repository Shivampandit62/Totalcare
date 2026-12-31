'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { readWishlist, removeWishlist, subscribeWishlist, type WishlistEntry } from '@/lib/wishlist';
import { getService } from '@/lib/queries';
import { ServiceCard } from '@/components/ServiceCard';
import type { ServiceItem } from '@/lib/types';

export default function WishlistPage() {
  const [entries, setEntries] = useState<WishlistEntry[] | null>(null);
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = () => setEntries(readWishlist());
    sync();
    const unsub = subscribeWishlist(sync);
    return unsub;
  }, []);

  useEffect(() => {
    if (!entries) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const resolved = await Promise.all(
        entries.map(async (e) => {
          try {
            const detail = await getService(e.id);
            if (detail) return detail as ServiceItem;
          } catch {
            /* fall back to snapshot */
          }
          return {
            id: e.id,
            title: e.title,
            slug: e.slug,
            description: e.description ?? '',
            basePrice: e.basePrice,
            priceUnit: e.priceUnit,
            durationMinutes: e.durationMinutes ?? null,
            isFeatured: e.isFeatured ?? false,
            category: e.category ?? null,
            categorySlug: e.categorySlug ?? null,
            image: e.image ?? undefined,
            ratingAvg: e.ratingAvg,
            ratingCount: e.ratingCount,
            providerName: e.providerName ?? null,
          } satisfies ServiceItem;
        }),
      );
      if (!cancelled) {
        setItems(resolved);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entries]);

  const count = items.length;
  const total = useMemo(
    () => items.reduce((sum, s) => sum + (Number(s.basePrice) || 0), 0),
    [items],
  );

  return (
    <main className="flex-1">
      <div className="page-container py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand">
              Saved for later
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Your Wishlist
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              {loading
                ? 'Loading your saved services…'
                : count
                  ? `${count} service${count === 1 ? '' : 's'} saved · combined base price ₹${total.toLocaleString('en-IN')}`
                  : 'Nothing saved yet. Tap the heart on any service to keep it here.'}
            </p>
          </div>
          <Link
            href="/services"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
          >
            Explore services
          </Link>
        </div>

        {loading && entries !== null && entries.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: Math.min(entries.length, 8) }).map((_, i) => (
              <div key={i} className="skeleton h-72 rounded-2xl" />
            ))}
          </div>
        ) : count === 0 ? (
          <div className="mt-10 rounded-3xl border border-line bg-mist/60 px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-7 w-7"
                aria-hidden
              >
                <path
                  d="M12 21s-7.2-4.6-9.5-8.6C.7 9.2 2.2 5.5 5.6 4.7 7.7 4.2 9.9 5 12 7.2 14.1 5 16.3 4.2 18.4 4.7c3.4.8 4.9 4.5 3.1 7.7C19.2 16.4 12 21 12 21z"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-ink">Your wishlist is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Browse services and save the ones you love — they will show up here with live pricing.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/services"
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                Browse services
              </Link>
              <Link
                href="/categories"
                className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-cloud"
              >
                All categories
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((s) => (
              <div key={s.id} className="relative">
                <ServiceCard service={s} />
                <button
                  type="button"
                  aria-label={`Remove ${s.title} from wishlist`}
                  onClick={() => removeWishlist(s.id)}
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface/95 text-danger shadow-card transition hover:bg-danger/5"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    className="h-4 w-4"
                    aria-hidden
                  >
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
