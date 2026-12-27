import type { Metadata } from 'next';
import Link from 'next/link';
import { SectionHeading } from '@/components/SectionHeading';

export const metadata: Metadata = {
  title: 'About — TOTALCARE',
  description:
    'TOTALCARE is a universal service, space discovery and arrangement ecosystem — one account for everything your home and events need.',
};

const steps = [
  {
    title: 'Discover',
    body: 'Browse services and bookable spaces with clear pricing, ratings and availability — no back-and-forth calls.',
  },
  {
    title: 'Book & pay',
    body: 'Pick a slot, confirm the quote and check out in one flow. Everything lives in the same account.',
  },
  {
    title: 'Track & get help',
    body: 'Follow bookings from your dashboard and raise a support ticket whenever something needs a human.',
  },
];

const reasons = [
  {
    title: 'One unified account',
    body: 'Cleaning, repairs, salon, events and spaces share the same profile, history and payments.',
  },
  {
    title: 'Transparent pricing',
    body: 'Quotes and rates are shown up front — you approve the price before anyone is dispatched.',
  },
  {
    title: 'Trusted professionals',
    body: 'Providers are reviewed by real customers, with ratings visible on every listing.',
  },
  {
    title: 'Support that answers',
    body: 'Tickets are tracked with reference numbers and answered by a real person, seven days a week.',
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
      <SectionHeading
        eyebrow="About"
        title="One place for every need"
        description="TOTALCARE is a universal service, space discovery and arrangement ecosystem."
      />
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted sm:text-base">
        <p>
          We connect customers with trusted service providers and bookable spaces — cleaning,
          repairs, moving, events, co-working, venues and more — under one account and one
          checkout flow.
        </p>
        <p>
          The platform pairs a public catalog with provider tooling, bookings, quotes, payments
          and support tickets so arrangements never scatter across chats and calls.
        </p>
      </div>

      <section id="how-it-works" className="mt-14 scroll-mt-24">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          How it works
        </h2>
        <ol className="mt-5 space-y-4">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-ink">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link
          href="/categories"
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Browse all categories
        </Link>
      </section>

      <section id="why-us" className="mt-14 scroll-mt-24">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Why choose us
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {reasons.map((r) => (
            <div key={r.title} className="rounded-2xl border border-line bg-mist p-5">
              <p className="font-bold text-ink">{r.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{r.body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
