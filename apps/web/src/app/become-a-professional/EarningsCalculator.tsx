'use client';

import { useState } from 'react';
import { money } from '@/lib/format';

export function EarningsCalculator() {
  const [jobsPerWeek, setJobsPerWeek] = useState(8);
  const [avgPrice, setAvgPrice] = useState(1200);

  const weekly = jobsPerWeek * avgPrice;
  const monthly = Math.round(weekly * 4.33);

  return (
    <div className="grid gap-8 rounded-3xl border border-line bg-surface p-6 shadow-card lg:grid-cols-2 lg:p-8">
      <div className="space-y-6">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label
              htmlFor="jobs-per-week"
              className="text-sm font-extrabold text-ink"
            >
              Jobs per week
            </label>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-extrabold text-brand">
              {jobsPerWeek}
            </span>
          </div>
          <input
            id="jobs-per-week"
            type="range"
            min={1}
            max={30}
            step={1}
            value={jobsPerWeek}
            onChange={(e) => setJobsPerWeek(Number(e.target.value))}
            className="mt-3 w-full accent-brand"
          />
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>1 job</span>
            <span>30 jobs</span>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="avg-price" className="text-sm font-extrabold text-ink">
              Average price per job
            </label>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-extrabold text-brand">
              {money(avgPrice)}
            </span>
          </div>
          <input
            id="avg-price"
            type="range"
            min={300}
            max={5000}
            step={50}
            value={avgPrice}
            onChange={(e) => setAvgPrice(Number(e.target.value))}
            className="mt-3 w-full accent-brand"
          />
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{money(300)}</span>
            <span>{money(5000)}</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted">
          Estimate only — gross earnings before platform fees, taxes and cancellations. Actual
          income depends on your category, availability and customer demand.
        </p>
      </div>

      <div className="flex flex-col justify-center gap-4 rounded-2xl bg-mist p-6 text-center lg:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
            Estimated weekly
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand sm:text-4xl">
            {money(weekly)}
          </p>
        </div>
        <div className="h-px bg-line" aria-hidden />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
            Estimated monthly
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {money(monthly)}
          </p>
        </div>
        <p className="text-xs text-muted">
          {jobsPerWeek} job{jobsPerWeek === 1 ? '' : 's'}/week × {money(avgPrice)} average
        </p>
        <a
          href="#apply"
          className="mt-1 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Start earning
        </a>
      </div>
    </div>
  );
}
