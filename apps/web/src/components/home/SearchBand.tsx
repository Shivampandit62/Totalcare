import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SearchBar } from '@/components/SearchBar';
import type { ServiceCategoryItem } from '@/lib/types';

export function SearchBand({ categories = [] }: { categories?: ServiceCategoryItem[] }) {
  const popularCategories = categories.slice(0, 8);

  return (
    <section className="page-container py-12">
      <Reveal>
        <div className="rounded-3xl border border-brand-line bg-gradient-to-b from-brand-soft/70 to-surface px-5 py-8 text-center sm:px-8 sm:py-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Search anything</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            What do you need done today?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Live suggestions as you type — or jump straight to one of the active categories below.
          </p>

          <div className="mx-auto mt-6 max-w-2xl text-left">
            <SearchBar large placeholder="Search active services or categories…" />
          </div>

          {popularCategories.length > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">Popular:</span>
              {popularCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/services?category=${encodeURIComponent(cat.slug)}`}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </Reveal>
    </section>
  );
}
