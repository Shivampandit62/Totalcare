import { LocationPicker } from '@/components/LocationPicker';
import { SearchBar } from '@/components/SearchBar';
import { StarRating } from '@/components/StarRating';

const trustChips = ['Verified professionals', 'Transparent pricing', 'Secure payments', 'Same-day slots'];

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-3 w-3" aria-hidden>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RatingCard() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-card">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">
        4.8
      </span>
      <div className="min-w-0">
        <StarRating rating={4.8} />
        <p className="text-xs text-muted">Average professional rating</p>
      </div>
    </div>
  );
}

function ProCard() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-card">
      <img
        src="/images/pro-portrait-1.jpg"
        alt="Rahul M., a verified NeedSpire AC technician"
        className="h-11 w-11 shrink-0 rounded-full object-cover"
        width={88}
        height={88}
        loading="lazy"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-ink">Rahul M. · AC Technician</p>
        <p className="text-xs text-muted">4.9 ★ · 320 jobs completed</p>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-soft/90 via-surface to-surface">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[26rem] w-[26rem] rounded-full bg-brand/10 blur-3xl"
      />
      <div className="page-container grid items-center gap-6 py-6 sm:py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-16">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-surface px-3.5 py-1.5 text-xs font-bold text-brand shadow-card">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5" aria-hidden>
              <path d="M10 2.5l6 2.6v4.2c0 3.7-2.5 7-6 8.4-3.5-1.4-6-4.7-6-8.4V5.1l6-2.6z" strokeLinejoin="round" />
              <path d="M7.4 10l1.8 1.8L13 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Trusted home services, booked in minutes
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Your Home,{' '}
            <span className="relative text-brand">
              Our Care.
              <svg
                aria-hidden
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1 left-0 h-2.5 w-full text-brand/30"
              >
                <path d="M2 9c40-6 120-8 196-4" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg">
            Book verified professionals for cleaning, repairs, salon, cooking and events —
            transparent pricing, secure payments and slots as early as today.
          </p>

          <div className="mt-7 max-w-xl">
            <SearchBar large />
          </div>

          <div className="mt-5 w-fit rounded-full border border-line bg-surface p-1 shadow-card">
            <LocationPicker />
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
            {trustChips.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckIcon />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative animate-fade-up" style={{ animationDelay: '120ms' }}>
          <div className="img-zoom relative overflow-hidden rounded-3xl border border-line shadow-float">
            <img
              src="/images/hero.jpg"
              alt="A bright, spotless living room after a NeedSpire deep clean"
              className="aspect-[4/3] w-full object-cover"
              width={1440}
              height={1080}
              fetchPriority="high"
            />
          </div>

          <div className="absolute -left-4 top-6 hidden animate-pop-in rounded-2xl border border-line bg-surface px-4 py-3 shadow-raised sm:block">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">
                4.8
              </span>
              <div>
                <StarRating rating={4.8} />
                <p className="text-xs text-muted">Average professional rating</p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-6 right-4 hidden animate-pop-in items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-raised sm:flex">
            <img
              src="/images/pro-portrait-1.jpg"
              alt="Rahul M., a verified NeedSpire AC technician"
              className="h-11 w-11 rounded-full object-cover"
              width={88}
              height={88}
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-ink">Rahul M. · AC Technician</p>
              <p className="text-xs text-muted">4.9 ★ · 320 jobs completed</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:hidden">
            <RatingCard />
            <ProCard />
          </div>
        </div>
      </div>
    </section>
  );
}
