import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import { ServiceCard } from '@/components/ServiceCard';
import type { ServiceItem } from '@/lib/types';

export function TrendingServices({ services, live }: { services: ServiceItem[]; live: boolean }) {
  return (
    <section className="bg-cloud py-14">
      <div className="page-container">
        <Reveal>
          <SectionHeading
            eyebrow="Trending now"
            title="What everyone is booking"
            description={
              live
                ? 'Trending on the Totalcare platform right now.'
                : 'Sample catalog — start the API to load live trending data.'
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
          <div className="no-scrollbar -mx-5 mt-8 overflow-x-auto px-5 pb-2 md:-mx-8 md:px-8">
            <div className="flex w-max gap-5">
              {services.map((s, i) => (
                <Reveal key={s.id} delay={i * 60} className="w-72 shrink-0 sm:w-80">
                  <ServiceCard service={s} compact className="h-full" />
                </Reveal>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">No services to show yet</p>
            <p className="mt-1 text-sm text-muted">Once services are published they will appear here.</p>
          </div>
        )}
      </div>
    </section>
  );
}
