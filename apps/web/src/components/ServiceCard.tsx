import Link from 'next/link';
import type { ServiceItem } from '@/lib/types';
import { formatDuration, money } from '@/lib/format';
import { categoryName, serviceImage } from '@/lib/catalog';
import { StarRating } from './StarRating';
import { WishlistButton } from './WishlistButton';
import { cn } from '@/lib/cn';

type Props = {
  service: ServiceItem;
  className?: string;
  compact?: boolean;
};

export function ServiceCard({ service, className, compact }: Props) {
  const image = service.image || serviceImage(service);
  const rating = service.ratingAvg ?? 0;
  const count = service.ratingCount ?? 0;

  return (
    <div className={cn('relative', className)}>
      <Link
        href={`/services/${service.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface card-hover"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-cloud">
          <img
            src={image}
            alt={service.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          {service.isFeatured ? (
            <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand shadow-card">
              Popular
            </span>
          ) : null}
          <span className="absolute bottom-3 left-3 rounded-full bg-dark-panel/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            {formatDuration(service.durationMinutes)}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {categoryName(service.categorySlug, service.category)}
            </p>
            {count > 0 ? <StarRating rating={rating} count={count} /> : null}
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug text-ink transition group-hover:text-brand">
            {service.title}
          </h3>

          {!compact ? (
            <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
              {service.description}
            </p>
          ) : (
            <div className="flex-1" />
          )}

          <div className="mt-4 flex items-end justify-between border-t border-line-soft pt-3">
            <div>
              <p className="text-[11px] text-muted">Starts at</p>
              <p className="text-lg font-extrabold leading-none text-ink">
                {money(service.basePrice)}
                <span className="text-xs font-semibold text-muted"> / {service.priceUnit}</span>
              </p>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-extrabold text-brand transition group-hover:bg-brand group-hover:text-white">
              Book Now
            </span>
          </div>
        </div>
      </Link>
      <WishlistButton service={service} size="sm" className="absolute right-3 top-3 z-10" />
    </div>
  );
}
