'use client';

import { useEffect, useState } from 'react';
import { money, initials } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * Provider avatar. Uses the shared portrait asset and falls back to an
 * initials badge if the image cannot be loaded.
 */
export function ProviderAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={cn(
          'flex items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand',
          className,
        )}
        aria-hidden
      >
        {initials(name)}
      </span>
    );
  }

  return (
    <img
      src="/images/pro-portrait-1.jpg"
      alt=""
      onError={() => setFailed(true)}
      className={cn('rounded-full object-cover ring-2 ring-brand-line', className)}
    />
  );
}

/**
 * Mobile-only sticky call-to-action. Sits above the fixed bottom navigation
 * and hides itself while the booking wizard is on screen so the two never
 * overlap.
 */
export function MobileBookingBar({
  price,
  unit,
  className,
}: {
  price: number;
  unit: string;
  className?: string;
}) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById('booking');
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setHidden(entry.isIntersecting);
      },
      { threshold: 0.04 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  if (hidden) return null;

  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-[calc(4.85rem+env(safe-area-inset-bottom,0px))] z-40 px-3.5 pb-1 lg:hidden',
        className,
      )}
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-float backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Starts at</p>
          <p className="truncate text-base font-extrabold leading-tight text-ink">
            {money(price)}
            <span className="text-xs font-semibold text-muted"> / {unit}</span>
          </p>
        </div>
        <a
          href="#booking"
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card transition active:scale-95 hover:bg-brand-dark"
        >
          Book now
        </a>
      </div>
    </div>
  );
}
