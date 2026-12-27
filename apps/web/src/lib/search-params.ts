import type { ServiceItem } from './types';
import { normalizeService } from './queries';

export type SortKey = 'relevance' | 'price-asc' | 'price-desc' | 'rating';

export type RawService = Parameters<typeof normalizeService>[0];

export const SORT_OPTIONS: ReadonlyArray<{ key: SortKey; label: string }> = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'rating', label: 'Top rated' },
];

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function normalizeSort(raw: string | null | undefined): SortKey {
  return SORT_OPTIONS.some((o) => o.key === raw) ? (raw as SortKey) : 'relevance';
}

export function sortServices(items: ServiceItem[], sort: SortKey): ServiceItem[] {
  if (sort === 'relevance') return items;
  const list = [...items];
  if (sort === 'price-asc') {
    list.sort((a, b) => a.basePrice - b.basePrice);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.basePrice - a.basePrice);
  } else {
    list.sort(
      (a, b) =>
        (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) ||
        (b.ratingCount ?? 0) - (a.ratingCount ?? 0),
    );
  }
  return list;
}

export function buildBrowseUrl(
  base: '/search' | '/services',
  opts: { q?: string; category?: string | null; sort?: SortKey },
): string {
  const sp = new URLSearchParams();
  const q = opts.q?.trim();
  if (q) sp.set('q', q);
  if (opts.category) sp.set('category', opts.category);
  if (opts.sort && opts.sort !== 'relevance') sp.set('sort', opts.sort);
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

export function matchCategories<T extends { name: string; slug: string }>(
  items: T[],
  q: string,
): T[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return items.filter(
    (c) => c.name.toLowerCase().includes(term) || c.slug.toLowerCase().includes(term),
  );
}
