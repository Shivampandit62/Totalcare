import { LocationPicker } from '@/components/LocationPicker';
import { Reveal } from '@/components/Reveal';

export function LocationBar() {
  return (
    <section className="bg-cloud">
      <div className="page-container py-6">
        <Reveal>
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5" aria-hidden>
                  <path d="M12 21s-7-5.2-7-11a7 7 0 1114 0c0 5.8-7 11-7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-ink">See professionals available near you</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">
                  Pick your city and area to check local pricing and same-day slots.
                </p>
              </div>
            </div>
            <div className="shrink-0 rounded-full border border-line bg-mist px-1 py-0.5">
              <LocationPicker />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
