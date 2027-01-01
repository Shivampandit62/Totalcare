'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  CITIES,
  areasFor,
  hasSavedLocation,
  readLocation,
  writeLocation,
  type SavedLocation,
} from '@/lib/locations';
import { detectLocationByIp } from '@/lib/ip-location';
import { cn } from '@/lib/cn';

type PanelPos = {
  mode: 'desktop' | 'mobile';
  top?: number;
  bottom?: number;
  left: number;
  width: number;
};

const PANEL_WIDTH = 360;
const GAP = 8;
const EDGE = 12;
const MIN_OPEN_SPACE = 300;

function clampLeft(rect: DOMRect, width: number): number {
  const max = window.innerWidth - width - EDGE;
  return Math.max(EDGE, Math.min(rect.left, max));
}

function computePos(rect: DOMRect): PanelPos {
  if (window.innerWidth < 640) {
    return { mode: 'mobile', left: 0, width: window.innerWidth };
  }
  const width = Math.min(PANEL_WIDTH, window.innerWidth - EDGE * 2);
  const left = clampLeft(rect, width);
  const spaceBelow = window.innerHeight - rect.bottom - GAP - EDGE;
  const spaceAbove = rect.top - GAP - EDGE;

  if (spaceBelow >= Math.min(MIN_OPEN_SPACE, window.innerHeight * 0.45)) {
    return { mode: 'desktop', top: rect.bottom + GAP, left, width };
  }
  if (spaceAbove > spaceBelow) {
    return { mode: 'desktop', bottom: window.innerHeight - rect.top + GAP, left, width };
  }
  return { mode: 'desktop', top: rect.bottom + GAP, left, width };
}

export function LocationPicker({ compact = false }: { compact?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const areaListRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const [loc, setLoc] = useState<SavedLocation>({ city: 'Mumbai', area: 'Andheri' });
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState('Mumbai');
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<PanelPos | null>(null);
  const [detectingIp, setDetectingIp] = useState(false);
  const [ipStatus, setIpStatus] = useState<string | null>(null);

  const reposition = useCallback(() => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos(computePos(rect));
  }, []);

  // Hydrate from storage + auto-detect via IP on first visit + listen for external changes
  useEffect(() => {
    const initial = readLocation();
    setLoc(initial);
    setCity(initial.city);

    let cancelled = false;
    if (!hasSavedLocation()) {
      setDetectingIp(true);
      void detectLocationByIp()
        .then((detected) => {
          if (cancelled || !detected || hasSavedLocation()) return;
          setLoc(detected);
          setCity(detected.city);
          writeLocation(detected);
        })
        .finally(() => {
          if (!cancelled) setDetectingIp(false);
        });
    }

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<SavedLocation>).detail;
      if (detail) {
        setLoc(detail);
        setCity(detail.city);
      }
    };
    window.addEventListener('tc:location', onChange);
    return () => {
      cancelled = true;
      window.removeEventListener('tc:location', onChange);
    };
  }, []);

  // Close on outside click / Escape / route change
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Close on navigation
  useEffect(() => {
    setOpen(false);
    setQuery('');
  }, [pathname]);

  // Position panel while open (resize + scroll)
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    reposition();
    const onResize = () => reposition();
    const onScroll = () => reposition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, reposition]);

  // Reset search + sync city whenever panel opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setCity(loc.city);
      if (areaListRef.current) areaListRef.current.scrollTop = 0;
    }
  }, [open, loc.city]);

  function openPanel() {
    setOpen(true);
    // Focus search shortly after paint
    requestAnimationFrame(() => searchRef.current?.focus());
  }

  async function detectViaIp() {
    setDetectingIp(true);
    setIpStatus(null);
    const detected = await detectLocationByIp();
    setDetectingIp(false);
    if (detected) {
      setLoc(detected);
      setCity(detected.city);
      writeLocation(detected);
      setIpStatus(`Detected via IP: ${detected.area ? `${detected.area}, ` : ''}${detected.city}`);
      setQuery('');
    } else {
      setIpStatus('Could not detect location from IP — please select manually.');
    }
  }

  function selectCity(name: string) {
    setCity(name);
    setIpStatus(null);
    // Reset area when switching to a different city (invalid combo)
    const next: SavedLocation =
      name === loc.city
        ? { ...loc, source: 'manual' }
        : { city: name, area: '', source: 'manual' };
    setLoc(next);
    writeLocation(next);
    if (areaListRef.current) areaListRef.current.scrollTop = 0;
  }

  function pickArea(area: string, cityOverride?: string) {
    const c = cityOverride ?? city;
    setIpStatus(null);
    const next: SavedLocation = { city: c, area, source: 'manual' };
    setLoc(next);
    setCity(c);
    writeLocation(next);
    setQuery('');
    setOpen(false);
  }

  const q = query.trim().toLowerCase();
  const activeAreas = areasFor(city);

  // Search results: matching cities + matching areas (across all cities)
  const matchedCities = q
    ? CITIES.filter((c) => c.name.toLowerCase().includes(q))
    : [];
  const matchedAreas: { city: string; area: string }[] = q
    ? CITIES.flatMap((c) =>
        c.areas.filter((a) => a.toLowerCase().includes(q)).map((a) => ({ city: c.name, area: a })),
      )
    : [];
  const noResults = q.length > 0 && matchedCities.length === 0 && matchedAreas.length === 0;

  const panel = (
    <>
      {/* Section 1 — Current location */}
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
              <path d="M12 21s-7-5.2-7-11a7 7 0 1114 0c0 5.8-7 11-7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Current location</p>
              {loc.source === 'ip' ? (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-brand">
                  IP detected
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-sm font-extrabold text-ink">
              {loc.area ? `${loc.area}, ` : ''}
              {loc.city}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              requestAnimationFrame(() => searchRef.current?.focus());
            }}
            className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[11px] font-bold text-brand transition hover:border-brand hover:bg-brand-soft"
          >
            Change
          </button>
        </div>

        <button
          type="button"
          onClick={() => void detectViaIp()}
          disabled={detectingIp}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-line bg-brand-soft/70 px-3 py-2 text-xs font-bold text-brand transition hover:bg-brand-soft disabled:opacity-60"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className={cn('h-3.5 w-3.5', detectingIp && 'animate-spin')}
            aria-hidden
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3m0 14v3M2 12h3m14 0h3" strokeLinecap="round" />
            <circle cx="12" cy="12" r="8" strokeDasharray="3 3" opacity={0.45} />
          </svg>
          {detectingIp ? 'Detecting location from IP…' : 'Detect my location (IP)'}
        </button>
        {ipStatus ? (
          <p className="mt-1.5 text-center text-[11px] font-semibold text-muted">{ipStatus}</p>
        ) : null}
      </div>

      {/* Search */}
      <div className="shrink-0 border-b border-line-soft px-4 py-3">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-3.8-3.8" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city or area…"
            aria-label="Search city or area"
            className="w-full rounded-xl border border-line bg-mist py-2.5 pl-9 pr-9 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/10"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cloud hover:text-ink"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable body */}
      {q ? (
        /* Search results */
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2" role="listbox">
          {noResults ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm font-bold text-ink">No matches for “{query.trim()}”</p>
              <p className="mt-1 text-xs text-muted">Try a different city or locality name.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                className="mt-3 rounded-full border border-line px-4 py-1.5 text-xs font-bold text-brand transition hover:bg-brand-soft"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              {matchedCities.length > 0 ? (
                <div className="mb-1">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                    Cities
                  </p>
                  {matchedCities.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      role="option"
                      aria-selected={c.name === loc.city}
                      onClick={() => selectCity(c.name)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-mist"
                    >
                      <span className="font-semibold text-ink">{c.name}</span>
                      <span className="text-xs text-muted">{c.areas.length} areas</span>
                    </button>
                  ))}
                </div>
              ) : null}
              {matchedAreas.length > 0 ? (
                <div>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                    Areas
                  </p>
                  {matchedAreas.map((m) => {
                    const selected = m.city === loc.city && m.area === loc.area;
                    return (
                      <button
                        key={`${m.city}-${m.area}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => pickArea(m.area, m.city)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition',
                          selected ? 'bg-brand-soft font-bold text-brand' : 'text-ink-soft hover:bg-mist',
                        )}
                      >
                        <span className="min-w-0 truncate">
                          {m.area}
                          <span className="ml-1.5 text-xs font-normal text-muted">· {m.city}</span>
                        </span>
                        {selected ? (
                          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-4 w-4 shrink-0">
                            <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Section 2 — Cities */}
          <div className="shrink-0 border-b border-line-soft px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Select your city</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CITIES.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => selectCity(c.name)}
                  aria-pressed={c.name === city}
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

          {/* Section 3 — Areas (independent scroll) */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 px-4 pb-1 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Areas in {city}
              </p>
            </div>
            <div
              ref={areaListRef}
              className="min-h-[120px] flex-1 overflow-y-auto overscroll-contain px-2 pb-3 pt-1"
              role="listbox"
              aria-label={`Areas in ${city}`}
            >
              {activeAreas.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted">No areas available.</p>
              ) : (
                activeAreas.map((area) => {
                  const selected = area === loc.area && city === loc.city;
                  return (
                    <button
                      key={area}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => pickArea(area)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition',
                        selected ? 'bg-brand-soft font-bold text-brand' : 'text-ink-soft hover:bg-mist',
                      )}
                    >
                      <span className="min-w-0 break-words">{area}</span>
                      {selected ? (
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-4 w-4 shrink-0">
                          <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </>
  );

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Location: ${loc.area ? `${loc.area}, ` : ''}${loc.city}. Change location`}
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
            <span className="block text-[11px] leading-tight text-muted">
              {detectingIp ? 'Detecting…' : loc.source === 'ip' ? 'Via IP · Change' : 'Change location'}
            </span>
          ) : null}
        </span>
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={cn('h-3.5 w-3.5 text-muted transition', open && 'rotate-180')}
        >
          <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && pos ? (
        pos.mode === 'mobile' ? (
          /* Mobile bottom sheet */
          <div className="fixed inset-0 z-[80]">
            <div
              className="absolute inset-0 bg-black/45 animate-fade-in"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <div
              role="dialog"
              aria-label="Select location"
              className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl border border-line bg-surface shadow-float animate-pop-in"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-line-soft px-4 py-3">
                <p className="text-sm font-extrabold text-ink">Select location</p>
                <button
                  type="button"
                  aria-label="Close location picker"
                  onClick={() => setOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition hover:bg-cloud"
                >
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col">{panel}</div>
            </div>
          </div>
        ) : (
          /* Desktop dropdown — fixed, viewport-clamped, above page content */
          <div
            role="dialog"
            aria-label="Select location"
            className="fixed z-[80] flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-pop-in"
            style={{
              top: pos.top,
              bottom: pos.bottom,
              left: pos.left,
              width: pos.width,
              maxHeight: 'min(72vh, 560px)',
            }}
          >
            {panel}
          </div>
        )
      ) : null}
    </div>
  );
}
