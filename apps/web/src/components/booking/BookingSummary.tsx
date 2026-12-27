'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { AddonOption, Totals } from './pricing';

export type SummaryProps = {
  packageLabel: string;
  quantity: number;
  totals: Totals;
  selectedAddons: AddonOption[];
  couponCode: string | null;
  providerName?: string | null;
};

function SummaryLines({
  packageLabel,
  quantity,
  totals,
  selectedAddons,
  couponCode,
  providerName,
}: SummaryProps) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex items-center justify-between gap-3">
        <dt className="min-w-0 truncate text-muted">
          {packageLabel} package × {quantity} {quantity === 1 ? 'unit' : 'units'}
        </dt>
        <dd className="shrink-0 font-bold text-ink">{money(totals.packageTotal)}</dd>
      </div>
      {selectedAddons.map((addon) => (
        <div key={addon.id} className="flex items-center justify-between gap-3">
          <dt className="min-w-0 truncate text-muted">{addon.label}</dt>
          <dd className="shrink-0 font-bold text-ink">{money(addon.price)}</dd>
        </div>
      ))}
      {totals.discount > 0 && couponCode ? (
        <div className="flex items-center justify-between gap-3">
          <dt className="min-w-0 truncate text-success">Coupon {couponCode}</dt>
          <dd className="shrink-0 font-bold text-success">−{money(totals.discount)}</dd>
        </div>
      ) : null}
      {providerName ? (
        <div className="flex items-center justify-between gap-3">
          <dt className="min-w-0 truncate text-muted">Professional</dt>
          <dd className="shrink-0 font-bold text-ink">{providerName}</dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
        <dt className="font-extrabold text-ink">Total</dt>
        <dd className="text-lg font-extrabold text-brand">{money(totals.total)}</dd>
      </div>
    </dl>
  );
}

export function DesktopSummary(props: SummaryProps) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">Order summary</p>
      <div className="mt-3">
        <SummaryLines {...props} />
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Estimate for this demo — payments are simulated and your provider confirms the final scope
        before work begins.
      </p>
    </div>
  );
}

export function MobileSummary(props: SummaryProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-line bg-surface/95 shadow-raised backdrop-blur-md">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3"
      >
        <span className="text-left">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
            Estimated total
          </span>
          <span className="block text-base font-extrabold leading-tight text-ink">
            {money(props.totals.total)}
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-xs font-extrabold text-brand">
          {open ? 'Hide' : 'Details'}
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn('h-3.5 w-3.5 transition-transform', open ? 'rotate-180' : '')}
            aria-hidden
          >
            <path d="M5 12.5l5-5 5 5" />
          </svg>
        </span>
      </button>
      {open ? (
        <div className="border-t border-line-soft px-4 py-3">
          <SummaryLines {...props} />
          <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
            Simulated estimate — no real charge is made in this environment.
          </p>
        </div>
      ) : null}
    </div>
  );
}
