'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export type SortOption<T extends string = string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  value: T;
  options: readonly SortOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
};

export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  className,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={rootRef} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-line bg-surface font-bold text-ink-soft transition hover:border-brand focus:border-brand focus:outline-none',
          size === 'sm' ? 'h-8 px-3.5 text-xs text-ink' : 'h-11 px-4 text-sm',
        )}
      >
        <span className="truncate">{current?.label ?? value}</span>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-muted transition',
            open && 'rotate-180',
          )}
        >
          <path d="M5 7.5l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-full overflow-hidden rounded-2xl border border-line bg-surface p-1 shadow-float animate-pop-in"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-left transition',
                    size === 'sm' ? 'text-xs' : 'text-sm',
                    active
                      ? 'bg-brand-soft font-extrabold text-brand'
                      : 'font-semibold text-ink-soft hover:bg-cloud hover:text-ink',
                  )}
                >
                  <span>{opt.label}</span>
                  {active ? (
                    <span aria-hidden className="text-[11px] font-extrabold text-brand">
                      ✓
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
