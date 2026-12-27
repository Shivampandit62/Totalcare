import type { Metadata } from 'next';
import Link from 'next/link';
import { CategoryCard } from '@/components/CategoryCard';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import { ServiceCard } from '@/components/ServiceCard';
import { pluralize } from '@/lib/format';
import { getCategories, getServices } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Categories',
  description:
    'Explore every service category — cleaning, repairs, salon, cooking, events and more.',
};

export default async function CategoriesPage() {
  const [{ items: categories, live }, { data: services }] = await Promise.all([
    getCategories(),
    getServices({ limit: 30 }),
  ]);

  const featured = services.items.filter((s) => s.isFeatured);
  const popular = (featured.length >= 3 ? featured : services.items).slice(0, 6);

  if (categories.length === 0) {
    return (
      <main className="flex-1">
        <div className="page-container py-16">
          <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
            <h1 className="text-2xl font-extrabold text-ink">No categories yet</h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              The catalog is being set up. Check back shortly — or browse all services
              directly.
            </p>
            <Link
              href="/services"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-3 text-sm font-extrabold text-white transition hover:bg-brand-dark"
            >
              Browse services
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-soft/80 via-surface to-surface">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl"
        />
        <div className="page-container relative animate-fade-up py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
            Service categories
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Everything your home needs, <span className="text-brand">in one place</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
            {live
              ? 'Pick a category to see services, transparent pricing and available slots.'
              : 'Sample catalog — start the API to load live data.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/services"
              className="rounded-full bg-brand px-5 py-3 text-sm font-extrabold text-white transition hover:bg-brand-dark"
            >
              All services
            </Link>
            <Link
              href="/search"
              className="rounded-full border border-line bg-surface px-5 py-3 text-sm font-extrabold text-ink transition hover:border-brand hover:text-brand"
            >
              Search instead
            </Link>
          </div>
        </div>
      </section>

      <section className="page-container py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Browse</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {pluralize(categories.length, 'category')}
            </h2>
          </div>
          <p className="text-sm text-muted">Tap a category to see matching services.</p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 3) * 50} className="relative flex h-full flex-col">
              {typeof c._count?.services === 'number' ? (
                <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-extrabold text-brand shadow-card">
                  {pluralize(c._count.services, 'service')}
                </span>
              ) : null}
              <CategoryCard
                href={`/services?category=${c.slug}`}
                name={c.name}
                description={c.description}
                image={c.image}
                className="flex-1"
              />
              {c.children && c.children.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                  {c.children.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/services?category=${sub.slug}`}
                      className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </Reveal>
          ))}
        </div>
      </section>

      {popular.length > 0 ? (
        <section className="bg-cloud py-12">
          <div className="page-container">
            <SectionHeading
              eyebrow="Popular now"
              title="Trending services"
              description="The most booked services across the NeedSpire platform."
              action={
                <Link
                  href="/services"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
                >
                  View all services
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                    <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              }
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
