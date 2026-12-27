'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import {
  SORT_OPTIONS,
  type SortKey,
  buildBrowseUrl,
  normalizeSort,
} from '@/lib/search-params';

type Props = {
  categories: { slug: string; name: string }[];
  q: string;
  category: string | null;
  sort: SortKey;
  className?: string;
};

const CHIP = 'shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition';

export function ServiceFilters({ categories, q, category, sort, className }: Props) {
  const router = useRouter();
  const [term, setTerm] = useState(q);

  useEffect(() => {
    setTerm(q);
  }, [q]);

  function apply(next: { q?: string; category?: string | null; sort?: SortKey }) {
    router.replace(buildBrowseUrl('/services', next));
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    apply({ q: term, category, sort });
  }

  function chipClass(slug: string | null) {
    return cn(
      CHIP,
      category === slug
        ? 'border-brand bg-brand text-white shadow-card'
        : 'border-line bg-surface text-ink-soft hover:border-brand hover:text-brand',
    );
  }

  const hasFilters = Boolean(q) || Boolean(category) || sort !== 'relevance';

  return (
    <div className={className}>
      <div
        role="group"
        aria-label="Filter by category"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
      >
        <Link href={buildBrowseUrl('/services', { q, sort })} className={chipClass(null)}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={buildBrowseUrl('/services', { q, category: c.slug, sort })}
            className={chipClass(c.slug)}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <form
        onSubmit={onSearch}
        role="search"
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search services…"
            aria-label="Search services"
            className="h-11 w-full rounded-full border border-line bg-surface pl-11 pr-10 text-sm text-ink placeholder:text-muted transition focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
          />
          {term ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setTerm('');
                apply({ q: '', category, sort });
              }}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cloud hover:text-ink"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>

        <label className="relative shrink-0 sm:w-52">
          <span className="sr-only">Sort services</span>
          <select
            value={sort}
            onChange={(e) =>
              apply({ q, category, sort: normalizeSort(e.target.value) })
            }
            className="h-11 w-full cursor-pointer appearance-none rounded-full border border-line bg-surface pl-4 pr-9 text-sm font-bold text-ink-soft transition hover:border-brand focus:border-brand focus:outline-none"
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

        {hasFilters ? (
          <Link
            href="/services"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface px-5 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
          >
            Clear filters
          </Link>
        ) : null}
      </form>
    </div>
  );
}
