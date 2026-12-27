import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms of use for the NeedSpire home-services marketplace.',
};

const SECTIONS: { h: string; p: string[] }[] = [
  {
    h: '1. Acceptance of these terms',
    p: [
      'By creating an account, browsing the catalog or making a booking on NeedSpire, you agree to these Terms & Conditions. If you do not agree, please do not use the platform.',
      'These terms apply to customers, service professionals and any other visitor of the NeedSpire website and application.',
    ],
  },
  {
    h: '2. Your account',
    p: [
      'You are responsible for keeping your login credentials secure and for all activity that happens under your account. Information you provide — including your name, email and phone — must be accurate and current.',
      'You may only update your own profile details. Roles such as professional or administrator are granted by the platform after verification.',
    ],
  },
  {
    h: '3. Bookings and service delivery',
    p: [
      'A booking request places you in a pending state until it is confirmed. Time slots are subject to availability, and a slot is only guaranteed once the booking status shows as confirmed.',
      'You agree to provide accurate addresses, access instructions and contact details so the professional can deliver the service. Missed appointments caused by unavailability at the given address may be treated as a no-show under our cancellation policy.',
    ],
  },
  {
    h: '4. Prices, quotes and payments',
    p: [
      'Prices shown on service listings are base estimates. Final amounts may vary with quantity, add-ons and any quoted items approved by you before the job starts.',
      'NeedSpire currently operates a simulated payments environment for demonstration purposes. Payment statuses shown in the app — such as paid, captured or refunded — are simulated; no real payment is processed and no real money is charged or returned through the platform at this stage.',
    ],
  },
  {
    h: '5. Coupons and offers',
    p: [
      'Coupon codes are applied to the booking estimate at checkout and are subject to minimum bill amounts, category restrictions, discount caps and expiry dates listed on the Offers page.',
      'Unless stated otherwise, one coupon can be used per booking and codes cannot be combined or exchanged for cash.',
    ],
  },
  {
    h: '6. Cancellations and refunds',
    p: [
      'Cancellations, no-shows and refunds are governed by our Cancellation Policy, which forms part of these terms. Please review it before confirming a booking.',
    ],
  },
  {
    h: '7. Service professionals',
    p: [
      'Professionals listed on NeedSpire must complete verification, hold the licences and insurance required for their trade, and deliver services with reasonable skill and care.',
      'Professionals may accept, quote on or decline jobs, but once a job is confirmed they are expected to arrive within the agreed slot and complete the work as described.',
    ],
  },
  {
    h: '8. Acceptable use',
    p: [
      'You must not misuse the platform — including scraping content, attempting unauthorized access, posting offensive material, manipulating reviews or using NeedSpire for any unlawful purpose.',
      'We may suspend or close accounts that violate these terms or create risk for other users.',
    ],
  },
  {
    h: '9. Liability',
    p: [
      'To the maximum extent permitted by law, NeedSpire is not liable for indirect or consequential losses arising from service delivery, availability of professionals or interruptions to the platform.',
      'Nothing in these terms limits liability that cannot be limited under applicable law.',
    ],
  },
  {
    h: '10. Changes to these terms',
    p: [
      'We may update these terms from time to time. The latest version will always be published on this page with an updated date, and continued use after changes means you accept the revised terms.',
    ],
  },
  {
    h: '11. Contact',
    p: [
      'Questions about these terms can be raised as a support ticket and our team will respond within working hours.',
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Legal</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Terms & Conditions
      </h1>
      <p className="mt-3 text-sm text-muted">Last updated: 17 December 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        These terms govern your use of NeedSpire — a marketplace for home services, spaces and
        event arrangements. Please read them carefully; they explain what you can expect from us
        and what we expect from you.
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
        <p className="text-sm font-extrabold text-ink">Need clarification?</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Raise a ticket on our support page and we will get back to you. You can also review our
          privacy and cancellation policies.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/support"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Contact support
          </Link>
          <Link
            href="/legal/privacy"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Privacy policy
          </Link>
          <Link
            href="/legal/cancellation"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Cancellation policy
          </Link>
        </div>
        <Link
          href="/"
          className="mt-5 inline-block text-sm font-bold text-brand hover:underline"
        >
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
