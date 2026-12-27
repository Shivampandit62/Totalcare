import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';

const reasons = [
  {
    title: 'Verified Professionals',
    body: 'Every professional is profiled, interviewed and verified before taking a single booking.',
    icon: (
      <path d="M12 3l7 3v5c0 4.4-3 8.3-7 10-4-1.7-7-5.6-7-10V6l7-3zM9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: 'Transparent Pricing',
    body: 'See starting prices up front on every service — no hidden charges added at your doorstep.',
    icon: <path d="M4 7h16M4 12h10M4 17h7M17 14l3 3-3 3M20 17h-6" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    title: 'Easy Online Booking',
    body: 'Book in a few taps — choose the service, pick a slot, confirm your address and you are done.',
    icon: <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    title: 'Secure Payments',
    body: 'Pay through encrypted payment flows with a clear, downloadable history in your dashboard.',
    icon: (
      <path
        d="M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: 'Reliable Customer Support',
    body: 'Raise a ticket any time and track every response in one place, from first message to resolution.',
    icon: (
      <path
        d="M4 13a8 8 0 1116 0M4 13v3a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zm16 0v3a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: 'Convenient Scheduling',
    body: 'Pick slots that fit your day, reschedule from your dashboard and stay in complete control.',
    icon: <path d="M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />,
  },
];

export function WhyChoose() {
  return (
    <section id="why-us" className="page-container scroll-mt-24 py-14">
      <Reveal>
        <SectionHeading
          align="center"
          eyebrow="Why choose NeedSpire"
          title="Built on trust, priced with clarity"
          description="The standards we hold every booking to — from the first search to the final payment."
        />
      </Reveal>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {reasons.map((r, i) => (
          <Reveal key={r.title} delay={(i % 3) * 70}>
            <div className="h-full rounded-2xl border border-line bg-surface p-6 transition hover:border-brand-line hover:shadow-raised">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5.5 w-5.5" aria-hidden>
                  {r.icon}
                </svg>
              </span>
              <h3 className="mt-4 text-base font-extrabold text-ink">{r.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.body}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/about"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand transition hover:underline"
        >
          More about NeedSpire
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
            <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </section>
  );
}
