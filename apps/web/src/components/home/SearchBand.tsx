import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SearchBar } from '@/components/SearchBar';
import { POPULAR_SEARCHES } from '@/lib/catalog';

export function SearchBand() {
  return (
    <section className="page-container py-12">
      <Reveal>
        <div className="rounded-3xl border border-brand-line bg-gradient-to-b from-brand-soft/70 to-surface px-5 py-8 text-center sm:px-8 sm:py-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Search anything</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            What do you need done today?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Live suggestions as you type — or jump straight to one of the popular searches below.
          </p>

          <div className="mx-auto mt-6 max-w-2xl text-left">
            <SearchBar large placeholder="Try “AC service”, “salon at home”, “deep clean”…" />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Popular:</span>
            {POPULAR_SEARCHES.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
