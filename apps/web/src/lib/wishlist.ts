'use client';

import { useEffect, useState } from 'react';

export type WishlistEntry = {
  id: string;
  slug: string;
  title: string;
  basePrice: number;
  priceUnit: string;
  image?: string | null;
  category?: string | null;
  categorySlug?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
  durationMinutes?: number | null;
  isFeatured?: boolean;
  providerName?: string | null;
  description?: string;
};

const KEY = 'ns.wishlist';
const listeners = new Set<() => void>();

export function readWishlist(): WishlistEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WishlistEntry[]) : [];
  } catch {
    return [];
  }
}

function writeWishlist(items: WishlistEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

export function isWishlisted(id: string): boolean {
  return readWishlist().some((i) => i.id === id);
}

export function toggleWishlist(entry: WishlistEntry): boolean {
  const items = readWishlist();
  const exists = items.some((i) => i.id === entry.id);
  writeWishlist(exists ? items.filter((i) => i.id !== entry.id) : [...items, entry]);
  return !exists;
}

export function removeWishlist(id: string) {
  writeWishlist(readWishlist().filter((i) => i.id !== id));
}

export function subscribeWishlist(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useWishlistIds(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const sync = () => setIds(new Set(readWishlist().map((i) => i.id)));
    sync();
    const unsub = subscribeWishlist(sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsub();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return ids;
}
