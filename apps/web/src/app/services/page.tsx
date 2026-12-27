import type { Metadata } from 'next';
import Link from 'next/link';
import { ServiceCard } from '@/components/ServiceCard';
import { SectionHeading } from '@/components/SectionHeading';
import { ServiceFilters } from '@/components/ServiceFilters';
import { getCategories, getServices } from '@/lib/queries';
import { firstParam, normalizeSort, sortServices } from '@/lib/search-params';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Browse home services, repairs, moving, events and more.',
};

type SearchParams = {
  q?: string | string[];
  category?: string | string[];
  sort?: string | string[];
};

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const categorySlug = firstParam(sp.category).trim();
  const sort = normalizeSort(firstParam(sp.sort));

  const { items: categories, allItems } = await getCategories();
  const pool = allItems && allItems.length > 0 ? allItems : categories;
  const activeCategory = categorySlug
    ? pool.find((c) => c.slug === categorySlug) ?? null
    : null;

  const { data, live } = await getServices({
    search: q || undefined,
    categorySlug: categorySlug || undefined,
    categoryId: activeCategory?.id,
    limit: 100,
  });

  const items = sortServices(data.items, sort);

  return (
    <main className="flex-1">
      <div className="page-container py-10">
        <SectionHeading
          eyebrow="Catalog"
          title={activeCategory ? activeCategory.name : 'Services'}
          description={
            activeCategory
              ? activeCategory.description ||
                `Browse every service in ${activeCategory.name}.`
              : live
                ? 'Browse verified professionals — search, filter and sort to find your service.'
                : 'Sample catalog — live services are temporarily unavailable.'
          }
          action={
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
            >
              All categories
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          }
        />

        <ServiceFilters
          categories={categories}
          q={q}
          category={categorySlug || null}
          sort={sort}
          className="mt-7"
        />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-extrabold text-ink">{items.length}</span>{' '}
            {items.length === 1 ? 'service' : 'services'}
            {q ? (
              <>
                {' '}
                matching <span className="font-semibold text-ink-soft">“{q}”</span>
              </>
            ) : null}
          </p>
          {!live ? (
            <p className="rounded-full bg-warning/10 px-3.5 py-1.5 text-xs font-bold text-warning">
              Sample catalog — live services are temporarily unavailable
            </p>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
            <p className="text-base font-extrabold text-ink">
              {q ? `No services match “${q}”` : 'No services in this category yet'}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {q
                ? 'Try a different keyword or clear your filters to see everything.'
                : 'New services are added regularly — browse all categories while you wait.'}
            </p>
            <Link
              href="/categories"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-3 text-sm font-extrabold text-white transition hover:bg-brand-dark"
            >
              Browse categories
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
