import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How NeedSpire collects, uses and protects your personal information.',
};

const SECTIONS: { h: string; p: string[] }[] = [
  {
    h: '1. What we collect',
    p: [
      'Account details: your name, email address, phone number and, if you choose to add one, an avatar image URL.',
      'Booking details: service selected, time slot, address, notes, quantity and quoted amounts, along with the status history of each booking.',
      'Support and notification data: tickets you raise, replies on them, and in-app notifications we send you.',
      'Technical data: authentication tokens and basic usage information stored in your browser (such as local storage entries used to keep you signed in).',
    ],
  },
  {
    h: '2. How we use it',
    p: [
      'To create and manage your account, confirm bookings and keep you updated on their status.',
      'To deliver support when you raise a ticket, and to show you relevant offers and notifications.',
      'To keep the platform safe — preventing misuse, enforcing our terms and improving the experience.',
      'We do not sell your personal information to third parties.',
    ],
  },
  {
    h: '3. Who we share it with',
    p: [
      'Service professionals receive the details required to fulfil your booking — typically your name, address, slot and service notes.',
      'Our staff and administrators can access account and booking data where necessary to operate the marketplace and resolve disputes.',
      'We share information only with service providers who help us run the platform, and only to the extent needed.',
    ],
  },
  {
    h: '4. Payments',
    p: [
      'NeedSpire currently runs a simulated payments environment. No real card or bank details are processed through the platform, and payment statuses displayed in the app are simulated for demonstration.',
      'If real payment processing is introduced, this policy will be updated before that happens and you will be informed of the change.',
    ],
  },
  {
    h: '5. Cookies and local storage',
    p: [
      'We use local storage to keep you signed in between visits and to remember interface preferences. You can clear these entries at any time through your browser, which will sign you out of NeedSpire.',
      'We do not use advertising trackers on this platform.',
    ],
  },
  {
    h: '6. Retention and security',
    p: [
      'We keep account and booking records for as long as your account is active or as needed to provide the service, comply with legal obligations and resolve disputes.',
      'Access to personal data is protected by authentication and role-based permissions. No method of transmission is completely secure, but we take reasonable steps to protect your information.',
    ],
  },
  {
    h: '7. Your rights',
    p: [
      'You can view and edit your name, phone and avatar any time from the profile page, and review your bookings and notifications from your dashboard.',
      'To correct anything else, export your data or request deletion of your account, raise a support ticket and our team will assist you.',
    ],
  },
  {
    h: '8. Children',
    p: [
      'NeedSpire is intended for users aged 18 and above. We do not knowingly collect information from children.',
    ],
  },
  {
    h: '9. Changes to this policy',
    p: [
      'We may update this policy as the platform evolves. The latest version will always be published on this page with an updated date.',
    ],
  },
  {
    h: '10. Contact',
    p: [
      'For privacy questions or requests, raise a ticket on our support page and we will respond within working hours.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Legal</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-muted">Last updated: 17 December 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        Your trust matters to us. This policy explains what personal information NeedSpire
        collects, why we collect it and the choices you have — in plain language.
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
        <p className="text-sm font-extrabold text-ink">Questions about your data?</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Raise a ticket and our team will help you access, correct or delete your information.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/support"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Contact support
          </Link>
          <Link
            href="/profile"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Edit my profile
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
