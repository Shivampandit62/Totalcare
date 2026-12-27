'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiPost, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { DesktopSummary, MobileSummary } from './BookingSummary';
import { addonsFor, computeTotals, packageLabel } from './pricing';
import { STEP_LABELS, type WizardState } from './types';
import { buildSlotEnd, buildSlotStart, slotEndLabel, todayIso } from './slots';
import {
  AddonsStep,
  AddressStep,
  ConfirmationStep,
  CouponStep,
  DateStep,
  PackageStep,
  PaymentStep,
  ServiceStep,
  TimeStep,
} from './steps';
import { ProviderStep } from './ProviderStep';

export type BookingWizardProps = {
  serviceId: string;
  serviceTitle: string;
  basePrice: number;
  slug?: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  image?: string;
  durationMinutes?: number | null;
  ratingAvg?: number;
  ratingCount?: number;
};

const initialState: WizardState = {
  quantity: 1,
  packageId: 'standard',
  addons: [],
  date: '',
  time: '',
  address: '',
  notes: '',
  providerProfileId: null,
  providerName: null,
  couponInput: '',
  appliedCoupon: null,
  paymentMethod: 'upi',
};

type CreatedBooking = { id: string; status?: string };

function WizardSkeleton() {
  return (
    <div
      className="rounded-3xl border border-line bg-surface p-4 sm:p-6"
      role="status"
      aria-live="polite"
    >
      <p className="text-sm font-semibold text-muted">Checking your session…</p>
      <div className="mt-4 space-y-3" aria-hidden>
        <div className="skeleton h-4 w-40 rounded-full" />
        <div className="skeleton h-2 w-full rounded-full" />
        <div className="skeleton h-44 w-full rounded-2xl" />
        <div className="skeleton h-10 w-36 rounded-full" />
      </div>
    </div>
  );
}

function Progress({
  step,
  maxStep,
  disabled,
  onJump,
}: {
  step: number;
  maxStep: number;
  disabled: boolean;
  onJump: (index: number) => void;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Step {step + 1} of {STEP_LABELS.length}
        </p>
        <p className="text-sm font-extrabold text-ink">{STEP_LABELS[step]}</p>
      </div>
      <div className="mt-2.5 flex gap-1.5">
        {STEP_LABELS.map((label, index) => {
          const reached = index <= maxStep;
          return (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={`Step ${index + 1}: ${label}`}
              aria-current={index === step ? 'step' : undefined}
              disabled={disabled || !reached}
              onClick={() => onJump(index)}
              className={cn(
                'relative h-2 flex-1 rounded-full transition-all after:absolute after:-inset-x-0 after:-inset-y-3 after:content-[""]',
                index <= step ? 'bg-brand' : reached ? 'bg-brand/30' : 'bg-line',
                (disabled || !reached) && 'cursor-default',
              )}
            />
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-muted">
        <span>{STEP_LABELS[0]}</span>
        <span>{STEP_LABELS[STEP_LABELS.length - 1]}</span>
      </div>
    </div>
  );
}

export function BookingWizard({
  serviceId,
  serviceTitle,
  basePrice,
  slug,
  categorySlug = null,
  categoryName = null,
  image,
  durationMinutes = null,
  ratingAvg,
  ratingCount,
}: BookingWizardProps) {
  const { user, ready } = useAuth();

  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [state, setState] = useState<WizardState>(initialState);
  const [today, setToday] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [slotConflict, setSlotConflict] = useState(false);
  const [authExpired, setAuthExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<CreatedBooking | null>(null);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  useEffect(() => {
    setToday(todayIso());
  }, []);

  const addonOptions = useMemo(() => addonsFor(categorySlug), [categorySlug]);
  const selectedAddons = useMemo(
    () => addonOptions.filter((addon) => state.addons.includes(addon.id)),
    [addonOptions, state.addons],
  );
  const totals = useMemo(
    () =>
      computeTotals({
        basePrice,
        quantity: state.quantity,
        packageId: state.packageId,
        addonOptions,
        addonIds: state.addons,
        couponCode: state.appliedCoupon,
        categorySlug,
      }),
    [basePrice, state.quantity, state.packageId, state.addons, state.appliedCoupon, addonOptions, categorySlug],
  );

  const pkgLabel = packageLabel(state.packageId);
  const loginHref = `/login?next=/services/${slug ?? serviceId}`;
  const slotLabel =
    state.date && state.time
      ? `${formatDate(new Date(`${state.date}T00:00:00`))}, ${state.time}–${slotEndLabel(state.time, durationMinutes)}`
      : '—';

  const summaryProps = {
    packageLabel: pkgLabel,
    quantity: state.quantity,
    totals,
    selectedAddons,
    couponCode: state.appliedCoupon,
    providerName: state.providerName,
  };

  function set<K extends keyof WizardState>(key: K, value: WizardState[K]) {
    setError(null);
    setSlotConflict(false);
    setAuthExpired(false);
    setState((prev) => {
      const next: WizardState = { ...prev };
      next[key] = value;
      return next;
    });
  }

  function toggleAddon(id: string) {
    setError(null);
    setState((prev) => ({
      ...prev,
      addons: prev.addons.includes(id)
        ? prev.addons.filter((a) => a !== id)
        : [...prev.addons, id],
    }));
  }

  function validateStep(index: number): string | null {
    if (index === 3) {
      if (!state.date) return 'Choose a date to continue';
      if (today && state.date < today) return 'That date has passed — pick today or a later date';
      return null;
    }
    if (index === 4) {
      if (!state.date) return 'Pick a date first';
      if (!state.time) return 'Pick a time slot to continue';
      const start = buildSlotStart(state.date, state.time);
      if (Number.isNaN(start.getTime())) return 'Choose a valid date and time';
      if (start.getTime() <= Date.now()) return 'That slot has already passed — choose a later time';
      return null;
    }
    if (index === 5) {
      const address = state.address.trim();
      if (address.length < 5) return 'Enter the full service address (at least 5 characters)';
      if (address.length > 400) return 'Address is too long — maximum 400 characters';
      return null;
    }
    if (index === 6) {
      if (!state.providerProfileId) {
        return 'Select a nearby service professional to continue';
      }
      return null;
    }
    if (index === 7) {
      const typed = state.couponInput.trim().toUpperCase();
      if (!typed) return null;
      if (state.appliedCoupon && typed === state.appliedCoupon.toUpperCase()) return null;
      return 'Apply the coupon first — or clear the box to continue without one';
    }
    return null;
  }

  function goNext() {
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    const next = Math.min(step + 1, STEP_LABELS.length - 1);
    setStep(next);
    setMaxStep((prev) => Math.max(prev, next));
  }

  function goBack() {
    setError(null);
    setSlotConflict(false);
    setAuthExpired(false);
    setStep((prev) => Math.max(0, prev - 1));
  }

  function jumpTo(index: number) {
    if (index > maxStep) return;
    setError(null);
    setSlotConflict(false);
    setAuthExpired(false);
    setStep(index);
  }

  async function submit() {
    if (!user || submitting) return;
    const problem = validateStep(4) ?? validateStep(5);
    if (problem) {
      setError(problem);
      setSlotConflict(true);
      setStep(4);
      return;
    }

    setSubmitting(true);
    setError(null);
    setSlotConflict(false);
    setAuthExpired(false);

    let bookingId: string | null = createdBookingId;
    try {
      if (!bookingId) {
        const created = await apiPost<CreatedBooking>('/bookings', {
          serviceId,
          ...(state.providerProfileId ? { providerProfileId: state.providerProfileId } : {}),
          slotStart: buildSlotStart(state.date, state.time).toISOString(),
          slotEnd: buildSlotEnd(state.date, state.time, durationMinutes).toISOString(),
          address: state.address.trim(),
          notes: state.notes.trim() || undefined,
          quantity: state.quantity,
        });
        bookingId = created.id;
        setBooking(created);
        setCreatedBookingId(created.id);
      }

      try {
        await apiPost<unknown>('/payments', { bookingId });
      } catch (payErr) {
        const alreadyExists =
          payErr instanceof ApiError &&
          payErr.status === 400 &&
          payErr.message.toLowerCase().includes('already exists');
        if (!alreadyExists) throw payErr;
      }

      setStep(STEP_LABELS.length - 1);
      setMaxStep(STEP_LABELS.length - 1);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setAuthExpired(true);
          setError('Your session has expired. Log in again to confirm this booking.');
        } else if (err.message.toLowerCase().includes('already booked')) {
          setSlotConflict(true);
          setError('That time slot was just taken by someone else. Please pick another slot.');
        } else if (err.message.toLowerCase().includes('past')) {
          setSlotConflict(true);
          setError('That slot is in the past — please pick a later time.');
        } else if (bookingId) {
          setError(
            `Booking #${bookingId.slice(0, 8)} is saved, but the payment could not be initialised: ${err.message}. Press “Pay & Confirm” to retry.`,
          );
        } else {
          setError(err.message);
        }
      } else {
        setError('Something went wrong while confirming your booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setState(initialState);
    setStep(0);
    setMaxStep(0);
    setError(null);
    setSlotConflict(false);
    setAuthExpired(false);
    setBooking(null);
    setCreatedBookingId(null);
    setSubmitting(false);
  }

  if (!ready) return <WizardSkeleton />;

  function renderStep() {
    switch (step) {
      case 0:
        return (
          <ServiceStep
            state={state}
            set={set}
            serviceTitle={serviceTitle}
            basePrice={basePrice}
            image={image}
            categoryName={categoryName}
            durationMinutes={durationMinutes}
            ratingAvg={ratingAvg}
            ratingCount={ratingCount}
          />
        );
      case 1:
        return <PackageStep state={state} set={set} basePrice={basePrice} />;
      case 2:
        return <AddonsStep state={state} toggleAddon={toggleAddon} addons={addonOptions} />;
      case 3:
        return <DateStep state={state} set={set} today={today} />;
      case 4:
        return (
          <TimeStep state={state} set={set} today={today} durationMinutes={durationMinutes} />
        );
      case 5:
        return <AddressStep state={state} set={set} />;
      case 6:
        return <ProviderStep serviceId={serviceId} state={state} set={set} />;
      case 7:
        return (
          <CouponStep
            state={state}
            set={set}
            subtotal={totals.subtotal}
            categorySlug={categorySlug}
          />
        );
      case 8:
        return (
          <PaymentStep
            state={state}
            set={set}
            totals={totals}
            packageLabel={pkgLabel}
            selectedAddons={selectedAddons}
            isLoggedIn={Boolean(user)}
            submitting={submitting}
            loginHref={loginHref}
            onSubmit={submit}
          />
        );
      default:
        return (
          <ConfirmationStep
            bookingId={booking?.id ?? ''}
            state={state}
            totals={totals}
            packageLabel={pkgLabel}
            serviceTitle={serviceTitle}
            slotLabel={slotLabel}
            onReset={reset}
          />
        );
    }
  }

  return (
    <div className="relative">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <Progress step={step} maxStep={maxStep} disabled={submitting} onJump={jumpTo} />

          <div key={step} className="animate-fade-in">
            {renderStep()}
          </div>

          {error ? (
            <div
              role="alert"
              className={cn(
                'mt-6 flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3 text-sm',
                authExpired
                  ? 'border-brand-line bg-brand-soft text-ink-soft'
                  : 'border-danger/30 bg-danger/5 text-danger',
              )}
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden
              >
                <circle cx="10" cy="10" r="7.4" />
                <path d="M10 6.4v4.4M10 13.4v.2" />
              </svg>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{error}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {slotConflict ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setSlotConflict(false);
                        setStep(4);
                      }}
                      className="rounded-full border border-danger/40 px-3.5 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10"
                    >
                      Choose another time
                    </button>
                  ) : null}
                  {authExpired ? (
                    <Link
                      href={loginHref}
                      className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-dark"
                    >
                      Log in again
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {step < STEP_LABELS.length - 1 ? (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line-soft pt-5">
              <button
                type="button"
                onClick={goBack}
                disabled={step === 0 || submitting}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-cloud disabled:opacity-40"
              >
                Back
              </button>
              {step <= 7 ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={submitting}
                  className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-dark disabled:opacity-60"
                >
                  Continue
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <DesktopSummary {...summaryProps} />
          </div>
        </aside>
      </div>

      <div className="sticky bottom-[4.75rem] z-30 mt-4 lg:hidden">
        <MobileSummary {...summaryProps} />
      </div>
    </div>
  );
}
