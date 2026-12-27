import Link from 'next/link';
import type { SpaceItem } from '@/lib/types';
import { money } from '@/lib/format';

export function formatSpaceRate(value: number | null, currency: string): string {
  if (value == null) return '—';
  const code = (currency || '').trim().toUpperCase();
  if (code && code !== 'INR') {
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: code,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      /* unknown currency code — fall back to INR */
    }
  }
  return money(value);
}

export function SpaceCard({ space }: { space: SpaceItem }) {
  return (
    <Link
      href={`/spaces/${space.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-brand/40 hover:shadow-card"
    >
      <div className="flex h-36 items-end justify-between bg-gradient-to-br from-brand-soft via-mist to-cloud p-5">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
          {space.city}
        </span>
        {space.isFeatured ? (
          <span className="rounded-full border border-brand-line bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
            Featured
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xl font-extrabold tracking-tight text-ink transition group-hover:text-brand">
            {space.title}
          </h3>
          <span className="shrink-0 text-sm font-bold text-brand">
            ★ {space.ratingAvg.toFixed(1)}
          </span>
        </div>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted line-clamp-3">
          {space.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {space.amenities.slice(0, 3).map((a) => (
            <span
              key={a.key}
              className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted"
            >
              {a.label}
            </span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-line pt-4">
          <div>
            <p className="text-xs text-muted">Up to {space.capacity} guests</p>
            <p className="text-lg font-extrabold text-ink">
              {formatSpaceRate(space.hourlyRate, space.currency)}
              <span className="text-sm font-normal text-muted"> / hour</span>
            </p>
          </div>
          <span className="text-xs text-muted">{space.address}</span>
        </div>
      </div>
    </Link>
  );
}
