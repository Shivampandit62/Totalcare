'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ServiceItem } from '@/lib/types';
import { ServiceCard } from './ServiceCard';

type Entry = { slug: string; title: string; image: string; at: number };

const KEY = 'tc.recently-viewed';

export function recordServiceView(service: {
  slug: string;
  title: string;
  image?: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(KEY);
    const list: Entry[] = raw ? JSON.parse(raw) : [];
    const next = [
      { slug: service.slug, title: service.title, image: service.image || '', at: Date.now() },
      ...list.filter((e) => e.slug !== service.slug),
    ].slice(0, 8);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('tc:recent'));
  } catch {
    /* ignore */
  }
}

export function RecentlyViewed({ services }: { services: ServiceItem[] }) {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    function load() {
      try {
        const raw = localStorage.getItem(KEY);
        setEntries(raw ? JSON.parse(raw) : []);
      } catch {
        setEntries([]);
      }
    }
    load();
    window.addEventListener('tc:recent', load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('tc:recent', load);
      window.removeEventListener('storage', load);
    };
  }, []);

  if (!entries.length) return null;

  const matched = entries
    .map((e) => services.find((s) => s.slug === e.slug))
    .filter(Boolean) as ServiceItem[];

  if (!matched.length) return null;

  return (
    <section className="page-container py-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Pick up where you left off</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Recently viewed</h2>
        </div>
      </div>
      <div className="hide-scroll -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
        {matched.map((s) => (
          <div key={s.id} className="w-72 shrink-0 snap-start">
            <ServiceCard service={s} compact />
          </div>
        ))}
      </div>
      <div className="mt-4">
        <Link href="/services" className="text-sm font-bold text-brand hover:underline">
          Browse all services →
        </Link>
      </div>
    </section>
  );
}
