'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { TIME_SLOTS, todayIso, buildSlotStart } from '@/components/booking/slots';
import { formatDate } from '@/lib/format';

type Props = {
  spaceTitle: string;
  spaceSlug: string;
};

export function AvailabilityPanel({ spaceTitle, spaceSlug }: Props) {
  const { user, ready } = useAuth();
  const [today, setToday] = useState('');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    setToday(todayIso());
  }, []);

  const now = Date.now();
  const canRequest = Boolean(user && date && slot);

  if (requested) {
    return (
      <div className="rounded-2xl border border-brand-line bg-brand-soft p-5">
        <p className="text-sm font-bold text-brand">Request ready to send</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Space bookings for <span className="font-bold text-ink">{spaceTitle}</span> are handled
          by our support team — there is no instant confirmation for venues. Preferred slot:{' '}
          <span className="font-bold text-ink">
            {formatDate(new Date(`${date}T00:00:00`))} · {slot}
          </span>
          . Send it over and we&apos;ll confirm availability with you.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/support?subject=space"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Contact support about this space
          </Link>
          <button
            type="button"
            onClick={() => setRequested(false)}
            className="rounded-full border border-line px-5 py-2.5 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
          >
            Change slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-ink">Pick a date</h3>
        <p className="mt-1 text-sm text-muted">
          Past dates are disabled — choose today or any future date.
        </p>
      </div>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">Date</span>
        <input
          type="date"
          value={date}
          min={today}
          disabled={!today}
          onChange={(e) => {
            setDate(e.target.value);
            setSlot('');
            setRequested(false);
          }}
          className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink outline-none transition [color-scheme:light] focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:opacity-60"
        />
      </label>

      <div>
        <h3 className="text-base font-extrabold text-ink">Pick a time slot</h3>
        <p className="mt-1 text-sm text-muted">
          {date
            ? `Slots for ${formatDate(new Date(`${date}T00:00:00`))}.`
            : 'Choose your date first.'}{' '}
          Slots that already passed today are disabled.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {TIME_SLOTS.map((value) => {
          const start = date ? buildSlotStart(date, value) : null;
          const passed = Boolean(start && date === today && start.getTime() <= now);
          const blocked = !date || passed;
          const selected = slot === value;
          return (
            <button
              key={value}
              type="button"
              disabled={blocked}
              aria-pressed={selected}
              onClick={() => setSlot(value)}
              className={cn(
                'rounded-2xl border px-3 py-3 text-left transition',
                selected
                  ? 'border-brand bg-brand-soft shadow-card'
                  : 'border-line bg-surface hover:border-brand-line hover:bg-mist',
                blocked && 'cursor-not-allowed opacity-45 hover:border-line hover:bg-surface',
              )}
            >
              <span className="block text-sm font-extrabold text-ink">{value}</span>
              <span className="mt-0.5 block text-[11px] text-muted">
                {!date ? 'pick a date' : passed ? 'already passed' : 'available'}
              </span>
            </button>
          );
        })}
      </div>

      {!ready ? <p className="text-sm text-muted">Checking session…</p> : null}
      {ready && !user ? (
        <p className="rounded-2xl bg-cloud px-4 py-3 text-sm text-muted">
          <Link
            href={`/login?next=${encodeURIComponent(`/spaces/${spaceSlug}`)}`}
            className="font-bold text-brand transition hover:underline"
          >
            Log in
          </Link>{' '}
          to request this space.
        </p>
      ) : null}
      {ready && user && !canRequest ? (
        <p className="rounded-2xl bg-cloud px-4 py-3 text-sm text-muted">
          Choose a date and a time slot to send your request.
        </p>
      ) : null}

      <button
        type="button"
        disabled={!ready || !canRequest}
        onClick={() => setRequested(true)}
        className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        Request this space
      </button>
      <p className="text-xs leading-relaxed text-muted">
        Slots shown here are indicative — every space booking is confirmed by the support team.
      </p>
    </div>
  );
}
