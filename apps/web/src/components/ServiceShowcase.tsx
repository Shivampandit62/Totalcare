'use client';

import { useMemo, useState } from 'react';
import type { ServiceItem } from '@/lib/types';
import { ServiceCard } from './ServiceCard';
import { cn } from '@/lib/cn';

type TabKey = 'popular' | 'trending' | 'recommended';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'popular', label: 'Popular' },
  { key: 'trending', label: 'Trending' },
  { key: 'recommended', label: 'Recommended' },
];

export function ServiceShowcase({ services }: { services: ServiceItem[] }) {
  const [tab, setTab] = useState<TabKey>('popular');

  const lists = useMemo(() => {
    const byRating = [...services].sort(
      (a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || Number(b.isFeatured) - Number(a.isFeatured),
    );
    const popular = [...services].sort(
      (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0),
    );

    const byCategory = new Map<string, ServiceItem[]>();
    for (const s of services) {
      const key = s.categorySlug || s.category || 'other';
      const list = byCategory.get(key) ?? [];
      list.push(s);
      byCategory.set(key, list);
    }
    const recommended: ServiceItem[] = [];
    const groups = [...byCategory.values()];
    for (let i = 0; groups.length && i < 20; i++) {
      for (const group of groups) {
        const item = group[i % group.length];
        if (item && !recommended.some((r) => r.id === item.id)) recommended.push(item);
      }
    }

    return { popular, trending: byRating, recommended };
  }, [services]);

  const active = lists[tab].slice(0, 6);

  return (
    <div>
      <div className="mb-6 flex gap-2 overflow-x-auto no-scrollbar" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-sm font-bold transition',
              tab === t.key
                ? 'bg-ink text-white'
                : 'border border-line bg-surface text-ink-soft hover:border-ink hover:text-ink',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {active.map((s) => (
          <ServiceCard key={`${tab}-${s.id}`} service={s} />
        ))}
      </div>

      {active.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <p className="text-sm font-semibold text-ink">No services to show yet</p>
          <p className="mt-1 text-sm text-muted">Once services are added they will appear here.</p>
        </div>
      ) : null}
    </div>
  );
}
