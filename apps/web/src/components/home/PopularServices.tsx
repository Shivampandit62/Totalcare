import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import { ServiceCard } from '@/components/ServiceCard';
import type { ServiceItem } from '@/lib/types';

export function PopularServices({ services, live }: { services: ServiceItem[]; live: boolean }) {
  return (
    <section className="page-container py-14">
      <Reveal>
        <SectionHeading
          eyebrow="Popular services"
          title="Customer favourites"
          description={
            live
              ? 'Most-booked services, updated live from the platform.'
              : 'Sample catalog — start the API to load live availability and pricing.'
          }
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
        <div
          className={`mt-8 grid gap-6 sm:grid-cols-2 ${services.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}
        >
          {services.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 70}>
              <ServiceCard service={s} className="h-full" />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-sm font-semibold text-ink">No services to show yet</p>
          <p className="mt-1 text-sm text-muted">Once services are published they will appear here.</p>
        </div>
      )}
    </section>
  );
}
