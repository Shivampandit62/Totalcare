'use client';

import { useEffect, useRef, useState } from 'react';
import { CITIES, areasFor, readLocation, writeLocation, type SavedLocation } from '@/lib/locations';
import { cn } from '@/lib/cn';

export function LocationPicker({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [loc, setLoc] = useState<SavedLocation>({ city: 'Mumbai', area: 'Andheri' });
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState('Mumbai');

  useEffect(() => {
    const initial = readLocation();
    setLoc(initial);
    setCity(initial.city);

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<SavedLocation>).detail;
      if (detail) setLoc(detail);
    };
    window.addEventListener('tc:location', onChange);
    return () => window.removeEventListener('tc:location', onChange);
  }, []);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function pick(area: string) {
    const next = { city, area };
    setLoc(next);
    writeLocation(next);
    setOpen(false);
  }

  const areas = areasFor(city);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 rounded-full text-left transition hover:bg-cloud',
          compact ? 'px-2 py-1.5' : 'px-3 py-2',
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 shrink-0 text-brand">
          <path d="M12 21s-7-5.2-7-11a7 7 0 1114 0c0 5.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold leading-tight text-ink">
            {loc.area ? `${loc.area}, ` : ''}
            {loc.city}
          </span>
          {!compact ? (
            <span className="block text-[11px] leading-tight text-muted">Change location</span>
          ) : null}
        </span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className={cn('h-3.5 w-3.5 text-muted transition', open && 'rotate-180')}>
          <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in">
          <div className="border-b border-line-soft px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Select your city</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CITIES.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCity(c.name)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-semibold transition',
                    c.name === city
                      ? 'bg-brand text-white'
                      : 'bg-mist text-ink-soft hover:bg-brand-soft hover:text-brand',
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-2" role="listbox">
            {areas.map((area) => (
              <button
                key={area}
                type="button"
                role="option"
                aria-selected={area === loc.area && city === loc.city}
                onClick={() => pick(area)}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition',
                  area === loc.area && city === loc.city
                    ? 'bg-brand-soft font-bold text-brand'
                    : 'text-ink-soft hover:bg-mist',
                )}
              >
                {area}
                {area === loc.area && city === loc.city ? (
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-4 w-4">
                    <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
