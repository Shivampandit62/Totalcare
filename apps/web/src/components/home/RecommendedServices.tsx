import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import { StarRating } from '@/components/StarRating';
import { categoryName, serviceImage } from '@/lib/catalog';
import { formatDuration, money } from '@/lib/format';
import type { ServiceItem } from '@/lib/types';

function RecommendedRow({ service }: { service: ServiceItem }) {
  const image = service.image || serviceImage(service);
  const count = service.ratingCount ?? 0;

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group flex h-full gap-4 rounded-2xl border border-line bg-surface p-3 card-hover"
    >
      <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-cloud sm:h-28 sm:w-36">
        <img
          src={image}
          alt={service.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          width={288}
          height={224}
          loading="lazy"
        />
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-dark-panel/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
          {formatDuration(service.durationMinutes)}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-muted">
            {categoryName(service.categorySlug, service.category)}
          </p>
          {count > 0 ? <StarRating rating={service.ratingAvg ?? 0} count={count} /> : null}
        </div>

        <h3 className="mt-1 line-clamp-1 text-base font-extrabold leading-snug text-ink transition group-hover:text-brand">
          {service.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted">{service.description}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="text-lg font-extrabold leading-none text-ink">
            {money(service.basePrice)}
            <span className="text-xs font-semibold text-muted"> / {service.priceUnit}</span>
          </p>
          <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-extrabold text-brand transition group-hover:bg-brand group-hover:text-white">
            Book Now
          </span>
        </div>
      </div>
    </Link>
  );
}

export function RecommendedServices({ services }: { services: ServiceItem[] }) {
  return (
    <section className="bg-brand-soft/60 py-14">
      <div className="page-container">
        <Reveal>
          <SectionHeading
            eyebrow="Recommended for you"
            title="Picked across every category"
            description="A balanced shortlist — top-rated work from cleaning to events, so there is always something worth booking."
            action={
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
              >
                View all services
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            }
          />
        </Reveal>

        {services.length ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {services.map((s, i) => (
              <Reveal key={s.id} delay={(i % 2) * 70}>
                <RecommendedRow service={s} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-brand-line bg-surface px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">Nothing to recommend yet</p>
            <p className="mt-1 text-sm text-muted">Recommendations appear once services are published.</p>
          </div>
        )}
      </div>
    </section>
  );
}
