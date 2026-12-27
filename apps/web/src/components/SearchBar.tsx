'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiGet } from '@/lib/api-client';
import { categoryImage, categoryName } from '@/lib/catalog';
import { money } from '@/lib/format';

type Suggestion = {
  id: string;
  title: string;
  slug: string;
  basePrice: number;
  categorySlug?: string | null;
  categoryName?: string | null;
};

type Props = {
  placeholder?: string;
  autoFocus?: boolean;
  large?: boolean;
  onSubmitted?: () => void;
  className?: string;
};

export function SearchBar({
  placeholder = 'What service are you looking for?',
  autoFocus,
  large,
  onSubmitted,
  className,
}: Props) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Suggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [liveCategories, setLiveCategories] = useState<{ id: string; name: string; slug: string }[]>([]);

  useEffect(() => {
    if (!open || liveCategories.length > 0) return;
    let cancelled = false;
    apiGet<{ items: { id: string; name: string; slug: string; parentId?: string | null }[] }>(
      '/services/categories',
    )
      .then((res) => {
        if (cancelled) return;
        const mains = (res.items || []).filter((c) => !c.parentId).slice(0, 8);
        setLiveCategories(mains);
      })
      .catch(() => {
        if (!cancelled) setLiveCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, liveCategories.length]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    const timer = setTimeout(async () => {
      try {
        const data = await apiGet<{ items: Suggestion[] }>(
          `/services?search=${encodeURIComponent(q)}&limit=6`,
        );
        setResults(data.items || []);
      } catch {
        setResults([]);
        setError('Search is unavailable right now');
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function go(term: string) {
    const q = term.trim();
    setOpen(false);
    onSubmitted?.();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const rows = results.length;
    if (e.key === 'ArrowDown' && rows) {
      e.preventDefault();
      setActive((i) => (i + 1) % (rows + 1));
    } else if (e.key === 'ArrowUp' && rows) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? rows : i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && active < rows) {
        const s = results[active];
        setOpen(false);
        onSubmitted?.();
        router.push(`/services/${s.slug}`);
      } else {
        go(query);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  const showPanel = open && (query.trim().length >= 2 || query.trim().length === 0);

  return (
    <div ref={wrapRef} className={cn('relative w-full', className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(query);
        }}
        className="relative"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          aria-label="Search services"
          className={cn(
            'w-full rounded-full border border-line bg-surface pl-11 pr-10 text-ink placeholder:text-muted',
            'transition focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none',
            large ? 'h-14 text-base shadow-raised' : 'h-11 text-sm shadow-card',
          )}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cloud hover:text-ink"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        ) : null}
      </form>

      {showPanel ? (
        <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full min-w-[300px] max-h-[65vh] overflow-y-auto rounded-2xl border border-line bg-surface shadow-float animate-pop-in sm:min-w-[420px]">
          {query.trim().length < 2 ? (
            <div className="p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Active categories
              </p>
              {liveCategories.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {liveCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSubmitted?.();
                        router.push(`/services?category=${encodeURIComponent(cat.slug)}`);
                      }}
                      className="rounded-full border border-line bg-mist px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted">Type at least 2 characters to search live services.</p>
              )}
            </div>
          ) : loading ? (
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
          ) : error ? (
            <div className="p-4 text-sm text-muted">{error}</div>
          ) : results.length === 0 ? (
            <div className="p-4">
              <p className="text-sm text-ink">
                No services match <span className="font-semibold">“{query}”</span>
              </p>
              <p className="mt-1 text-xs text-muted">Try a category or a shorter keyword.</p>
              <button
                type="button"
                onClick={() => go(query)}
                className="mt-3 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                See all results
              </button>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-2">
              {results.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => {
                      setOpen(false);
                      onSubmitted?.();
                      router.push(`/services/${s.slug}`);
                    }}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2.5 text-left transition',
                      active === i ? 'bg-brand-soft' : 'hover:bg-mist',
                    )}
                  >
                    <img
                      src={categoryImage(s.categorySlug ?? s.categoryName ?? undefined)}
                      alt=""
                      className="h-10 w-10 rounded-lg object-cover"
                      loading="lazy"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {s.title}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {categoryName(s.categorySlug, s.categoryName)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-brand">
                      {money(s.basePrice)}
                    </span>
                  </button>
                </li>
              ))}
              <li className="mt-1 border-t border-line-soft pt-1">
                <button
                  type="button"
                  onMouseEnter={() => setActive(results.length)}
                  onClick={() => go(query)}
                  className={cn(
                    'flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold text-brand transition',
                    active === results.length ? 'bg-brand-soft' : 'hover:bg-mist',
                  )}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
                  </svg>
                  Search for “{query}”
                </button>
              </li>
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}
