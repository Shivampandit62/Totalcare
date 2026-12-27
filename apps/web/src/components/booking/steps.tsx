'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { COUPONS, validateCoupon } from '@/lib/offers';
import { formatDate, formatDuration, money, pluralize } from '@/lib/format';
import { readLocation } from '@/lib/locations';
import { StarRating } from '@/components/StarRating';
import { cn } from '@/lib/cn';
import type { PaymentMethod, SetState, WizardState } from './types';
import { PACKAGES, packageUnitPrice, type AddonOption, type Totals } from './pricing';
import {
  POPULAR_SLOT,
  TIME_SLOTS,
  addDaysIso,
  buildSlotStart,
  nextWeekendIso,
  slotEndLabel,
} from './slots';

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <circle cx="10" cy="10" r="7.2" />
      <path d="M10 6v4.2l2.8 1.7" />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
      <path d="M3 8.5h14M7 2.8v3.2M13 2.8v3.2" />
    </svg>
  );
}

function TagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M3.5 10.7V4.6a1.1 1.1 0 011.1-1.1h6.1l5.8 5.8-7.2 7.2-5.8-5.8z" />
      <circle cx="7.4" cy="7.4" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <circle cx="10" cy="10" r="7.4" />
      <path d="M10 9.2v4.4M10 6.6v.2" />
    </svg>
  );
}

type ServiceStepProps = {
  state: WizardState;
  set: SetState;
  serviceTitle: string;
  basePrice: number;
  image?: string;
  categoryName?: string | null;
  durationMinutes?: number | null;
  ratingAvg?: number;
  ratingCount?: number;
};

export function ServiceStep({
  state,
  set,
  serviceTitle,
  basePrice,
  image,
  categoryName,
  durationMinutes,
  ratingAvg,
  ratingCount,
}: ServiceStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex gap-4 rounded-2xl border border-line bg-mist p-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-cloud">
          {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            {categoryName || 'Service'}
          </p>
          <h3 className="mt-1 text-sm font-extrabold leading-snug text-ink sm:text-base">
            {serviceTitle}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {typeof ratingAvg === 'number' && ratingAvg > 0 ? (
              <StarRating rating={ratingAvg} count={ratingCount ?? 0} />
            ) : null}
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="h-3.5 w-3.5" />
              {formatDuration(durationMinutes)}
            </span>
          </div>
        </div>
      </div>

      <div>
        <p className="text-sm font-extrabold text-ink">How many units?</p>
        <p className="mt-0.5 text-xs text-muted">
          Rooms, areas or units that need servicing. You can adjust this any time.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => set('quantity', Math.max(1, state.quantity - 1))}
              disabled={state.quantity <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-ink transition hover:bg-cloud disabled:opacity-35"
            >
              −
            </button>
            <span className="w-10 text-center text-lg font-extrabold text-ink">
              {state.quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => set('quantity', Math.min(20, state.quantity + 1))}
              disabled={state.quantity >= 20}
              className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-ink transition hover:bg-cloud disabled:opacity-35"
            >
              +
            </button>
          </div>
          <span className="text-sm font-semibold text-muted">
            {pluralize(state.quantity, 'unit')}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-line bg-brand-soft p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
          Live price preview
        </p>
        <p className="mt-1.5 text-sm text-ink-soft">
          {money(basePrice)} × {state.quantity} ={' '}
          <span className="text-lg font-extrabold text-ink">{money(basePrice * state.quantity)}</span>
        </p>
        <p className="mt-1 text-xs text-muted">Pick a package next to build your full estimate.</p>
      </div>
    </div>
  );
}

type PackageStepProps = {
  state: WizardState;
  set: SetState;
  basePrice: number;
};

export function PackageStep({ state, set, basePrice }: PackageStepProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-ink">Choose your package</h3>
        <p className="mt-1 text-sm text-muted">
          Package prices are per unit and multiply with your quantity.
        </p>
      </div>
      <div role="radiogroup" aria-label="Package" className="grid gap-3 sm:grid-cols-3">
        {PACKAGES.map((pkg) => {
          const selected = state.packageId === pkg.id;
          const price = packageUnitPrice(basePrice, pkg.id);
          return (
            <button
              key={pkg.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => set('packageId', pkg.id)}
              className={cn(
                'relative flex flex-col rounded-2xl border p-4 text-left transition',
                selected
                  ? 'border-brand bg-brand-soft shadow-card'
                  : 'border-line bg-surface hover:border-brand-line hover:bg-mist',
              )}
            >
              {pkg.popular ? (
                <span className="absolute -top-2.5 right-3 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  Most popular
                </span>
              ) : null}
              <span className="text-sm font-extrabold text-ink">{pkg.name}</span>
              <span className="mt-0.5 text-xs leading-snug text-muted">{pkg.blurb}</span>
              <span className="mt-3 text-xl font-extrabold text-ink">
                {money(price)}
                <span className="text-xs font-semibold text-muted"> / unit</span>
              </span>
              <ul className="mt-3 space-y-1.5 border-t border-line-soft pt-3">
                {pkg.includes.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-1.5 text-xs leading-snug text-ink-soft"
                  >
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <span
                className={cn(
                  'mt-3 rounded-full py-1.5 text-center text-xs font-extrabold transition',
                  selected ? 'bg-brand text-white' : 'bg-cloud text-ink-soft',
                )}
              >
                {selected ? 'Selected' : `Choose ${pkg.name}`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type AddonsStepProps = {
  state: WizardState;
  toggleAddon: (id: string) => void;
  addons: AddonOption[];
};

export function AddonsStep({ state, toggleAddon, addons }: AddonsStepProps) {
  const selectedTotal = addons
    .filter((a) => state.addons.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-ink">Add anything extra?</h3>
        <p className="mt-1 text-sm text-muted">Optional extras — skip this step if you don&apos;t need any.</p>
      </div>
      <ul className="space-y-2.5">
        {addons.map((addon) => {
          const checked = state.addons.includes(addon.id);
          return (
            <li key={addon.id}>
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition',
                  checked
                    ? 'border-brand bg-brand-soft'
                    : 'border-line bg-surface hover:bg-mist',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleAddon(addon.id)}
                  className="h-4 w-4 shrink-0 accent-brand"
                />
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">
                  {addon.label}
                </span>
                <span className="shrink-0 text-sm font-extrabold text-ink">
                  +{money(addon.price)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between rounded-2xl bg-cloud px-4 py-3 text-sm">
        <span className="text-muted">Add-ons selected</span>
        <span className="font-extrabold text-ink">{money(selectedTotal)}</span>
      </div>
      <p className="text-xs text-muted">Your running estimate updates in the summary.</p>
    </div>
  );
}

type DateStepProps = {
  state: WizardState;
  set: SetState;
  today: string;
};

export function DateStep({ state, set, today }: DateStepProps) {
  const quick: { label: string; value: string }[] = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDaysIso(1) },
    { label: 'Weekend', value: nextWeekendIso() },
  ].filter((q) => Boolean(q.value) && (!today || q.value >= today));

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">When should we come?</h3>
        <p className="mt-1 text-sm text-muted">Past dates are disabled — pick today or any future date.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {quick.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => set('date', q.value)}
            className={cn(
              'rounded-full border px-4 py-2 text-sm font-bold transition',
              state.date === q.value
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line bg-surface text-ink-soft hover:border-brand-line hover:bg-mist',
            )}
          >
            {q.label}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">Date</span>
        <input
          type="date"
          value={state.date}
          min={today}
          onChange={(e) => set('date', e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink outline-none transition [color-scheme:light] focus:border-brand"
        />
      </label>
      <div className="flex items-center gap-2 rounded-2xl bg-cloud px-4 py-3 text-sm">
        <CalendarIcon className="h-4 w-4 shrink-0 text-brand" />
        <span className="text-muted">Selected:</span>
        <span className="font-bold text-ink">
          {state.date ? formatDate(new Date(`${state.date}T00:00:00`)) : 'No date chosen yet'}
        </span>
      </div>
    </div>
  );
}

type TimeStepProps = {
  state: WizardState;
  set: SetState;
  today: string;
  durationMinutes?: number | null;
};

export function TimeStep({ state, set, today, durationMinutes }: TimeStepProps) {
  const now = Date.now();

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">Pick a time slot</h3>
        <p className="mt-1 text-sm text-muted">
          {state.date
            ? `Slots for ${formatDate(new Date(`${state.date}T00:00:00`))} ·`
            : 'Choose your date first ·'}{' '}
          visit lasts {formatDuration(durationMinutes)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {TIME_SLOTS.map((slot) => {
          const slotStart = buildSlotStart(state.date, slot);
          const passed = state.date === today && slotStart.getTime() <= now;
          const blocked = !state.date || passed;
          const selected = state.time === slot;
          return (
            <button
              key={slot}
              type="button"
              disabled={blocked}
              aria-pressed={selected}
              onClick={() => set('time', slot)}
              className={cn(
                'relative rounded-2xl border px-3 py-3 text-left transition',
                selected
                  ? 'border-brand bg-brand-soft shadow-card'
                  : 'border-line bg-surface hover:border-brand-line hover:bg-mist',
                blocked && 'cursor-not-allowed opacity-45 hover:border-line hover:bg-surface',
              )}
            >
              <span className="block text-sm font-extrabold text-ink">{slot}</span>
              <span className="mt-0.5 block text-[11px] text-muted">
                till {slotEndLabel(slot, durationMinutes)}
              </span>
              {slot === POPULAR_SLOT && !blocked ? (
                <span className="absolute -top-2 right-2 rounded-full bg-warning px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                  Popular
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Slots that already passed today are disabled. Your end time is calculated from the service
        duration.
      </p>
      {state.time ? (
        <div className="flex items-center gap-2 rounded-2xl bg-cloud px-4 py-3 text-sm">
          <ClockIcon className="h-4 w-4 shrink-0 text-brand" />
          <span className="text-muted">Selected:</span>
          <span className="font-bold text-ink">
            {state.time} – {slotEndLabel(state.time, durationMinutes)}
          </span>
        </div>
      ) : null}
    </div>
  );
}

type AddressStepProps = {
  state: WizardState;
  set: SetState;
};

export function AddressStep({ state, set }: AddressStepProps) {
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem('tc.location')) {
        const loc = readLocation();
        setSaved(`${loc.area}, ${loc.city}`);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">Where is the service needed?</h3>
        <p className="mt-1 text-sm text-muted">
          The professional needs the full address to reach you on time.
        </p>
      </div>

      {saved ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-brand-soft px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
              Saved location
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-ink">{saved}</p>
          </div>
          <button
            type="button"
            onClick={() => set('address', saved)}
            className="shrink-0 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
          >
            Use this address
          </button>
        </div>
      ) : null}

      <label className="block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">
          Service address
        </span>
        <textarea
          value={state.address}
          onChange={(e) => set('address', e.target.value)}
          rows={3}
          maxLength={400}
          placeholder="Flat / house no., street, landmark, city"
          className="mt-1.5 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-muted focus:border-brand"
        />
        <span className="mt-1 block text-[11px] text-muted">
          {state.address.trim().length}/400 characters · minimum 5 required
        </span>
      </label>

      <label className="block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">
          Notes for the professional (optional)
        </span>
        <textarea
          value={state.notes}
          onChange={(e) => set('notes', e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Access codes, parking details, preferences…"
          className="mt-1.5 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-muted focus:border-brand"
        />
      </label>
    </div>
  );
}

type CouponStepProps = {
  state: WizardState;
  set: SetState;
  subtotal: number;
  categorySlug?: string | null;
};

export function CouponStep({ state, set, subtotal, categorySlug }: CouponStepProps) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const appliedResult = state.appliedCoupon
    ? validateCoupon(state.appliedCoupon, subtotal, categorySlug)
    : null;

  function apply() {
    const code = state.couponInput.trim();
    if (!code) {
      setMsg({ ok: false, text: 'Enter a coupon code first' });
      return;
    }
    const result = validateCoupon(code, subtotal, categorySlug);
    if (result.ok) {
      set('appliedCoupon', result.coupon.code);
      set('couponInput', result.coupon.code);
      setMsg({ ok: true, text: `${result.coupon.code} applied — you save ${money(result.discount)}` });
    } else {
      setMsg({ ok: false, text: result.reason });
    }
  }

  function remove() {
    set('appliedCoupon', null);
    set('couponInput', '');
    setMsg(null);
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">Got a coupon code?</h3>
        <p className="mt-1 text-sm text-muted">Apply it to your estimate — or continue without one.</p>
      </div>

      <div className="flex gap-2">
        <input
          value={state.couponInput}
          onChange={(e) => {
            set('couponInput', e.target.value);
            setMsg(null);
          }}
          placeholder="Enter coupon code"
          autoComplete="off"
          aria-label="Coupon code"
          className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-bold uppercase tracking-wide text-ink outline-none transition placeholder:font-normal placeholder:normal-case placeholder:text-muted focus:border-brand"
        />
        <button
          type="button"
          onClick={apply}
          disabled={!state.couponInput.trim()}
          className="shrink-0 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-surface transition hover:bg-ink-soft disabled:opacity-40"
        >
          Apply
        </button>
      </div>

      {msg ? (
        <p className={cn('text-xs font-semibold', msg.ok ? 'text-success' : 'text-danger')}>
          {msg.text}
        </p>
      ) : null}

      {state.appliedCoupon ? (
        <div
          className={cn(
            'rounded-2xl border p-4',
            appliedResult?.ok ? 'border-success/30 bg-success/5' : 'border-warning/30 bg-warning/5',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TagIcon className="h-4 w-4 text-success" />
              <span className="text-sm font-extrabold tracking-wide text-ink">
                {state.appliedCoupon}
              </span>
              {appliedResult && appliedResult.ok ? (
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-success">
                  Saving {money(appliedResult.discount)}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={remove}
              className="text-xs font-bold text-danger transition hover:underline"
            >
              Remove
            </button>
          </div>
          {appliedResult && !appliedResult.ok ? (
            <p className="mt-2 text-xs font-semibold text-warning">
              {appliedResult.reason} — remove it or add more to your estimate.
            </p>
          ) : null}
        </div>
      ) : null}

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Available offers</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {COUPONS.slice(0, 3).map((coupon) => (
            <button
              key={coupon.code}
              type="button"
              onClick={() => {
                set('couponInput', coupon.code);
                setMsg(null);
              }}
              className="rounded-full border border-dashed border-brand-line bg-brand-soft px-3.5 py-2 text-left transition hover:border-brand"
            >
              <span className="block text-xs font-extrabold text-brand">{coupon.code}</span>
              <span className="block text-[11px] text-ink-soft">{coupon.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-2xl bg-cloud px-4 py-3 text-xs leading-relaxed text-muted">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <span>
          Coupons apply to your estimated total of {money(subtotal)} and are re-checked before
          payment.
        </span>
      </div>
    </div>
  );
}

type PaymentStepProps = {
  state: WizardState;
  set: SetState;
  totals: Totals;
  packageLabel: string;
  selectedAddons: AddonOption[];
  isLoggedIn: boolean;
  submitting: boolean;
  loginHref: string;
  onSubmit: () => void;
};

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  hint: string;
  icon: ReactNode;
}[] = [
  {
    id: 'upi',
    label: 'UPI',
    hint: 'GPay, PhonePe, Paytm & any UPI app',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden
      >
        <rect x="6" y="2.5" width="12" height="19" rx="3" />
        <path d="M10.5 18.5h3" />
        <path d="M9.5 8.5l5 3.5-5 3.5" />
      </svg>
    ),
  },
  {
    id: 'card',
    label: 'Credit / debit card',
    hint: 'Visa, Mastercard, RuPay',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        className="h-5 w-5"
        aria-hidden
      >
        <rect x="2.5" y="5" width="19" height="14" rx="3" />
        <path d="M2.5 9.5h19M6 15h4" />
      </svg>
    ),
  },
  {
    id: 'cash',
    label: 'Cash on service',
    hint: 'Pay the professional after the job',
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        className="h-5 w-5"
        aria-hidden
      >
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M6 10.5v3M18 10.5v3" />
      </svg>
    ),
  },
];

export function PaymentStep({
  state,
  set,
  totals,
  packageLabel,
  selectedAddons,
  isLoggedIn,
  submitting,
  loginHref,
  onSubmit,
}: PaymentStepProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">Review &amp; pay</h3>
        <p className="mt-1 text-sm text-muted">Check your estimate, pick how you&apos;d like to pay.</p>
      </div>

      <div className="rounded-2xl border border-line bg-mist p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Order summary</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">
              {packageLabel} package × {state.quantity} {state.quantity === 1 ? 'unit' : 'units'}
            </dt>
            <dd className="font-bold text-ink">{money(totals.packageTotal)}</dd>
          </div>
          {selectedAddons.map((addon) => (
            <div key={addon.id} className="flex items-center justify-between gap-3">
              <dt className="text-muted">{addon.label}</dt>
              <dd className="font-bold text-ink">{money(addon.price)}</dd>
            </div>
          ))}
          {totals.discount > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-success">Coupon {state.appliedCoupon}</dt>
              <dd className="font-bold text-success">−{money(totals.discount)}</dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
            <dt className="font-extrabold text-ink">Total</dt>
            <dd className="text-xl font-extrabold text-brand">{money(totals.total)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          The booking record stores the base quote ({money(totals.baseQuote)}) — your provider
          confirms package extras before work begins.
        </p>
      </div>

      <fieldset>
        <legend className="text-xs font-bold uppercase tracking-wider text-muted">
          Payment method
        </legend>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
          {PAYMENT_METHODS.map((method) => {
            const selected = state.paymentMethod === method.id;
            return (
              <label
                key={method.id}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition',
                  selected
                    ? 'border-brand bg-brand-soft shadow-card'
                    : 'border-line bg-surface hover:bg-mist',
                )}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value={method.id}
                  checked={selected}
                  onChange={() => set('paymentMethod', method.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-brand"
                />
                <span className="min-w-0">
                  <span
                    className={cn(
                      'flex items-center gap-1.5 text-sm font-extrabold',
                      selected ? 'text-brand' : 'text-ink',
                    )}
                  >
                    {method.icon}
                    {method.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                    {method.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex items-start gap-2.5 rounded-2xl border border-brand-line bg-brand-soft px-4 py-3">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft">
          <span className="font-extrabold text-ink">Simulated payments.</span> This environment does
          not process real money — no card or UPI is charged, and capture is completed manually by
          an admin. Cash on service is paid directly to the professional.
        </p>
      </div>

      {isLoggedIn ? (
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-brand px-6 py-3.5 text-sm font-extrabold text-white shadow-card transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden
              />
              Processing…
            </>
          ) : (
            'Pay & Confirm'
          )}
        </button>
      ) : (
        <div className="rounded-2xl border border-brand-line bg-brand-soft p-5 text-center">
          <p className="text-sm font-extrabold text-ink">Log in to confirm your booking</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            Your selections are ready — log in (or sign up) and you&apos;ll come straight back here
            to finish.
          </p>
          <Link
            href={loginHref}
            className="mt-3.5 inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
          >
            Log in or sign up
          </Link>
        </div>
      )}
    </div>
  );
}

type ConfirmationStepProps = {
  bookingId: string;
  state: WizardState;
  totals: Totals;
  packageLabel: string;
  serviceTitle: string;
  slotLabel: string;
  onReset: () => void;
};

export function ConfirmationStep({
  bookingId,
  state,
  totals,
  packageLabel,
  serviceTitle,
  slotLabel,
  onReset,
}: ConfirmationStepProps) {
  return (
    <div className="py-2 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success animate-pop-in">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-7 w-7"
          aria-hidden
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h3 className="mt-4 text-xl font-extrabold text-ink">Booking submitted</h3>
      <p className="mt-1.5 text-sm text-muted">
        Your request is in — the provider will confirm your slot shortly.
      </p>

      <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-mist px-4 py-2 text-sm">
        <span className="text-muted">Reference</span>
        <span className="font-extrabold tracking-wide text-ink">#{bookingId.slice(0, 8)}</span>
      </span>

      <dl className="mx-auto mt-6 max-w-md space-y-2.5 rounded-2xl border border-line bg-mist p-4 text-left text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Service</dt>
          <dd className="text-right font-bold text-ink">{serviceTitle}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Package</dt>
          <dd className="text-right font-bold text-ink">
            {packageLabel} × {state.quantity} {state.quantity === 1 ? 'unit' : 'units'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">When</dt>
          <dd className="text-right font-bold text-ink">{slotLabel}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Address</dt>
          <dd className="text-right font-bold text-ink">{state.address}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-2.5">
          <dt className="text-muted">Estimated total</dt>
          <dd className="text-right font-extrabold text-brand">{money(totals.total)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Payment</dt>
          <dd className="text-right font-bold text-ink">
            Simulated · <span className="text-warning">PENDING</span>
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/dashboard?tab=bookings"
          className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
        >
          View my bookings
        </Link>
        <Link
          href="/services"
          className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition hover:bg-cloud"
        >
          Browse services
        </Link>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition hover:bg-cloud"
        >
          Book another
        </button>
      </div>
    </div>
  );
}
