'use client';

import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ServiceCard } from '@/components/ServiceCard';
import { apiGet } from '@/lib/api-client';
import { POPULAR_SEARCHES, categoryImage, categoryName } from '@/lib/catalog';
import { money } from '@/lib/format';
import { getCategories, getServices, normalizeService } from '@/lib/queries';
import type { Paginated, ServiceCategoryItem, ServiceItem } from '@/lib/types';
import { cn } from '@/lib/cn';
import {
  type RawService,
  type SortKey,
  SORT_OPTIONS,
  buildBrowseUrl,
  matchCategories,
  normalizeSort,
  sortServices,
} from '@/lib/search-params';

type Category = ServiceCategoryItem & { image: string; description: string };

const CHIP =
  'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition';

export default function SearchPage() {
  return (
    <main className="flex-1">
      <div className="page-container py-8 sm:py-12">
        <Suspense fallback={<SearchFallback />}>
          <SearchContent />
        </Suspense>
      </div>
    </main>
  );
}

function SearchFallback() {
  return (
    <div className="animate-fade-in" aria-hidden>
      <div className="skeleton h-4 w-24 rounded" />
      <div className="skeleton mt-3 h-9 w-72 max-w-full rounded" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full rounded" />
      <div className="skeleton mt-6 h-14 w-full rounded-full" />
      <div className="mt-5 flex gap-2">
        <div className="skeleton h-8 w-16 rounded-full" />
        <div className="skeleton h-8 w-28 rounded-full" />
        <div className="skeleton h-8 w-24 rounded-full" />
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="skeleton aspect-[16/10]" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-4 w-2/3 rounded" />
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-5 w-1/2 rounded" />
      </div>
    </div>
  );
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const categorySlug = searchParams.get('category') ?? '';
  const sort = normalizeSort(searchParams.get('sort'));

  const [input, setInput] = useState(q);
  const [suggestions, setSuggestions] = useState<ServiceItem[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setInput(q);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    getCategories()
      .then(({ items }) => {
        if (!cancelled) setCategories(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const term = input.trim();
    if (term.length < 2 || term === q) {
      setSuggestions([]);
      setSuggesting(false);
      return;
    }
    let cancelled = false;
    setSuggesting(true);
    const timer = setTimeout(() => {
      apiGet<Paginated<RawService>>(
        `/services?search=${encodeURIComponent(term)}&limit=6`,
      )
        .then((data) => {
          if (!cancelled) setSuggestions((data?.items ?? []).map(normalizeService));
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setSuggesting(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [input, q]);

  useEffect(() => {
    if (!q && !categorySlug) {
      setResults([]);
      setFailed(false);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFailed(false);

    (async () => {
      try {
        const params = new URLSearchParams();
        if (q) params.set('search', q);
        if (categorySlug) {
          const { items } = await getCategories();
          const cat = items.find((c) => c.slug === categorySlug);
          if (cat) params.set('categoryId', cat.id);
          if (cancelled) return;
        }
        params.set('limit', '60');
        const data = await apiGet<Paginated<RawService>>(
          `/services?${params.toString()}`,
        );
        if (cancelled) return;
        let items = (data?.items ?? []).map(normalizeService);
        if (items.length === 0) {
          const fallback = await getServices({
            search: q || undefined,
            categorySlug: categorySlug || undefined,
            limit: 60,
          });
          if (cancelled) return;
          items = fallback.data.items;
        }
        if (categorySlug) {
          items = items.filter(
            (s) => s.categorySlug === categorySlug || s.category === categorySlug,
          );
        }
        setResults(items);
      } catch {
        if (!cancelled) {
          setResults([]);
          setFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [q, categorySlug, attempt]);

  const sorted = useMemo(() => sortServices(results, sort), [results, sort]);
  const matched = useMemo(() => matchCategories(categories, q), [categories, q]);
  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug) ?? null
    : null;
  const hasFilters = Boolean(categorySlug) || sort !== 'relevance';

  function goto(next: { q?: string; category?: string | null; sort?: SortKey }) {
    router.replace(buildBrowseUrl('/search', next));
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setShowSuggest(false);
    goto({ q: input, category: categorySlug || null, sort });
  }

  function onClearInput() {
    setInput('');
    setSuggestions([]);
    setShowSuggest(false);
    if (q) goto({ q: '', category: categorySlug || null, sort });
  }

  function onClearFilters() {
    goto({ q, category: null, sort: 'relevance' });
  }

  const idle = !q && !categorySlug;
  const idleChip =
    'rounded-full border border-line bg-mist px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand';

  return (
    <div className="animate-fade-up">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Search</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Find the service you need
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Search across cleaning, repairs, salon, cooking, events and more.
        </p>
      </div>

      <div className="relative mt-6">
        <form onSubmit={onSearch} role="search" className="flex items-center gap-2">
          <div className="relative flex-1">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={input}
              placeholder="What service are you looking for?"
              aria-label="Search services"
              onChange={(e) => {
                setInput(e.target.value);
                setShowSuggest(true);
              }}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setShowSuggest(false)}
              className="h-14 w-full rounded-full border border-line bg-surface pl-12 pr-11 text-base text-ink shadow-raised placeholder:text-muted transition focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
            />
            {input ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={onClearInput}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cloud hover:text-ink"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            ) : null}
          </div>
          <button
            type="submit"
            className="h-14 shrink-0 rounded-full bg-brand px-6 text-sm font-extrabold text-white transition hover:bg-brand-dark"
          >
            Search
          </button>
        </form>

        {showSuggest && input.trim().length >= 2 ? (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in">
            {suggesting ? (
              <div className="space-y-2 p-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 rounded-xl p-2">
                    <div className="skeleton h-10 w-10 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3 w-2/3 rounded" />
                      <div className="skeleton h-3 w-1/3 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : suggestions.length === 0 ? (
              <p className="p-4 text-sm text-muted">
                No quick matches — press Search to see full results.
              </p>
            ) : (
              <ul className="max-h-80 overflow-y-auto py-2">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setShowSuggest(false);
                        router.push(`/services/${s.slug}`);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-mist"
                    >
                      <img
                        src={s.image ?? categoryImage(s.categorySlug)}
                        alt=""
                        loading="lazy"
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {s.title}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {categoryName(s.categorySlug, s.category)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-brand">
                        {money(s.basePrice)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by category"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
        >
          {categories.length === 0 ? (
            <>
              <div className="skeleton h-8 w-16 rounded-full" />
              <div className="skeleton h-8 w-28 rounded-full" />
              <div className="skeleton h-8 w-24 rounded-full" />
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => goto({ q, category: null, sort })}
                className={cn(
                  CHIP,
                  !categorySlug
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
                )}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => goto({ q, category: c.slug, sort })}
                  className={cn(
                    CHIP,
                    categorySlug === c.slug
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
                  )}
                >
                  {c.name}
                </button>
              ))}
            </>
          )}
        </div>

        <label className="relative shrink-0">
          <span className="sr-only">Sort results</span>
          <select
            value={sort}
            onChange={(e) =>
              goto({ q, category: categorySlug || null, sort: normalizeSort(e.target.value) })
            }
            className="h-10 w-full cursor-pointer appearance-none rounded-full border border-line bg-surface pl-4 pr-9 text-sm font-bold text-ink-soft transition hover:border-brand focus:border-brand focus:outline-none sm:w-auto"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
          >
            <path d="M5 7.5l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </label>
      </div>

      {q && matched.length > 0 ? (
        <div className="mt-5 rounded-2xl border border-brand-line bg-brand-soft/60 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">
            Matching categories
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {matched.map((c) => (
              <Link
                key={c.slug}
                href={`/services?category=${c.slug}`}
                className="rounded-full border border-brand-line bg-surface px-3.5 py-1.5 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="min-h-5 text-sm text-muted">
          {loading ? (
            'Searching…'
          ) : failed ? null : (
            <>
              <span className="font-extrabold text-ink">{sorted.length}</span>{' '}
              {sorted.length === 1 ? 'result' : 'results'}
              {q ? (
                <>
                  {' '}
                  for <span className="font-semibold text-ink-soft">“{q}”</span>
                </>
              ) : null}
              {activeCategory ? (
                <>
                  {' '}
                  in <span className="font-semibold text-ink-soft">{activeCategory.name}</span>
                </>
              ) : null}
            </>
          )}
        </p>
        {hasFilters && !failed ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-sm font-bold text-brand transition hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {failed ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 px-6 py-14 text-center">
          <p className="text-base font-extrabold text-ink">Something went wrong</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            We couldn&apos;t run your search right now. Check your connection and try
            again.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="mt-5 rounded-full bg-brand px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-brand-dark"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="mt-2 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : idle ? (
        <div className="mt-2 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-base font-extrabold text-ink">Start typing to search</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Look for a service by name, or pick a popular search below to get going.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {POPULAR_SEARCHES.slice(0, 8).map((term) => (
              <Link key={term} href={`/search?q=${encodeURIComponent(term)}`} className={idleChip}>
                {term}
              </Link>
            ))}
          </div>
          <Link
            href="/categories"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-brand-dark"
          >
            Browse categories
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      ) : sorted.length === 0 ? (
        <div className="mt-2 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-base font-extrabold text-ink">
            No services match {q ? `“${q}”` : 'your filters'}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Try a shorter keyword, pick a different category, or browse everything by
            category.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {POPULAR_SEARCHES.slice(0, 6).map((term) => (
              <Link key={term} href={`/search?q=${encodeURIComponent(term)}`} className={idleChip}>
                {term}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {hasFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-extrabold text-ink transition hover:border-brand hover:text-brand"
              >
                Clear filters
              </button>
            ) : null}
            <Link
              href="/categories"
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-brand-dark"
            >
              Browse categories
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-2 grid animate-fade-in gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
      )}
    </div>
  );
}
