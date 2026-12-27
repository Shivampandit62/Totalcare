import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy',
  description: 'How to cancel a Totalcare booking, when refunds apply and how they are processed.',
};

const SECTIONS: { h: string; p: string[] }[] = [
  {
    h: '1. Overview',
    p: [
      'Plans change — and we would rather you cancel than no-show. This policy explains how to cancel a booking, when charges may apply and how refunds are handled on Totalcare.',
      'You can cancel a booking yourself from your dashboard at any time while it is pending, confirmed or in progress.',
    ],
  },
  {
    h: '2. How to cancel',
    p: [
      'Open your dashboard, go to the Bookings tab, find the booking and choose “Cancel booking”. Confirm in the dialog and the status will change to cancelled immediately.',
      'If a job has already been completed, cancellation is no longer possible from the app — raise a support ticket instead and our team will review your case.',
    ],
  },
  {
    h: '3. Cancellation windows',
    p: [
      'Pending bookings: cancel any time before confirmation — there is no charge.',
      'Confirmed bookings cancelled more than 12 hours before the scheduled slot: free cancellation, with any advance amount fully refunded.',
      'Confirmed bookings cancelled within 12 hours of the slot: a cancellation fee of up to 25% of the quoted total may apply to cover the professional’s reserved time.',
      'No-shows — where the professional arrives at the given address and nobody is available: treated as a completed visit, with no refund.',
    ],
  },
  {
    h: '4. Cancellations by professionals',
    p: [
      'If a professional or the platform cancels or reschedules a confirmed booking, you are never charged for it. Any amount paid is refunded in full, and we will help you rebook at the earliest slot.',
    ],
  },
  {
    h: '5. How refunds work',
    p: [
      'Approved refunds are initiated to the original payment method and are reflected against the booking in your dashboard.',
      'Totalcare currently operates a simulated payments environment, so refunds are recorded in-app for demonstration purposes and no real money moves at this stage. When live payments are enabled, standard refund timelines will apply and this policy will be updated accordingly.',
    ],
  },
  {
    h: '6. Non-refundable situations',
    p: [
      'Services that have been performed in part or full before the cancellation request.',
      'Discounts and coupons applied to a booking are adjusted when the remaining amount falls below the coupon’s minimum bill.',
      'No-shows and repeated late cancellations, which may also affect future booking requests.',
    ],
  },
  {
    h: '7. Disputes and exceptions',
    p: [
      'If you believe a fee was applied incorrectly, or a service was not delivered as described, raise a support ticket within 7 days of the slot and our team will review the booking history with you.',
      'We may make exceptions to this policy at our discretion, particularly where a professional failed to attend or the service was materially different from the listing.',
    ],
  },
  {
    h: '8. Changes to this policy',
    p: [
      'We may update these cancellation terms from time to time. The latest version will always be published on this page with an updated date, and applies to bookings confirmed after the update.',
    ],
  },
];

export default function CancellationPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Legal</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Cancellation & Refund Policy
      </h1>
      <p className="mt-3 text-sm text-muted">Last updated: 17 December 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        A clear, fair policy for when plans change — whether you need to cancel, a professional
        cannot make it, or something about the job was not as expected.
      </p>

      <div className="mt-10 space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.h}>
            <h2 className="text-lg font-extrabold tracking-tight text-ink">{s.h}</h2>
            <div className="mt-2 space-y-3">
              {s.p.map((para) => (
                <p key={para} className="text-sm leading-relaxed text-muted">
                  {para}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-line bg-mist p-5 sm:p-6">
        <p className="text-sm font-extrabold text-ink">Need to cancel or dispute a charge?</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Cancel anytime from your bookings tab, or raise a ticket and our team will review it
          with you.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard?tab=bookings"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            My bookings
          </Link>
          <Link
            href="/support"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Raise a ticket
          </Link>
          <Link
            href="/legal/terms"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Terms & conditions
          </Link>
        </div>
        <Link href="/" className="mt-5 inline-block text-sm font-bold text-brand hover:underline">
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
