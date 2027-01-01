'use client';

import { useEffect, useState } from 'react';
import { useWishlistIds, toggleWishlist, type WishlistEntry } from '@/lib/wishlist';
import { cn } from '@/lib/cn';

type Props = {
  service: {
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
  className?: string;
  size?: 'sm' | 'md';
};

export function WishlistButton({ service, className, size = 'md' }: Props) {
  const ids = useWishlistIds();
  const saved = ids.has(service.id);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <button
      type="button"
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const entry: WishlistEntry = {
          id: service.id,
          slug: service.slug,
          title: service.title,
          basePrice: service.basePrice,
          priceUnit: service.priceUnit,
          image: service.image ?? null,
          category: service.category ?? null,
          categorySlug: service.categorySlug ?? null,
          ratingAvg: service.ratingAvg,
          ratingCount: service.ratingCount,
          durationMinutes: service.durationMinutes ?? null,
          isFeatured: service.isFeatured,
          providerName: service.providerName ?? null,
          description: service.description,
        };
        toggleWishlist(entry);
      }}
      className={cn(
        'flex items-center justify-center rounded-full border border-line bg-surface/95 text-ink shadow-card backdrop-blur transition hover:border-brand hover:text-brand active:scale-95',
        size === 'sm' ? 'h-10 w-10 lg:h-8 lg:w-8' : 'h-11 w-11 lg:h-10 lg:w-10',
        saved && 'border-brand/40 text-brand',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill={mounted && saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={2}
        className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'}
        aria-hidden
      >
        <path
          d="M12 21s-7.2-4.6-9.5-8.6C.7 9.2 2.2 5.5 5.6 4.7 7.7 4.2 9.9 5 12 7.2 14.1 5 16.3 4.2 18.4 4.7c3.4.8 4.9 4.5 3.1 7.7C19.2 16.4 12 21 12 21z"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
