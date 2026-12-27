import type { Metadata } from 'next';
import Link from 'next/link';
import { SectionHeading } from '@/components/SectionHeading';

export const metadata: Metadata = {
  title: 'Events — TOTALCARE',
  description:
    'Weddings, corporate offsites and private parties — spaces, vendors and support in one place.',
};

const items = [
  {
    title: 'Weddings & Receptions',
    body: 'Venue, catering, décor and photography — one coordinated plan.',
  },
  {
    title: 'Corporate Offsites',
    body: 'Meeting spaces, AV, travel desks and team activities.',
  },
  {
    title: 'Private Parties',
    body: 'Birthdays, anniversaries and pop-up gatherings with end-to-end setup.',
  },
];

export default function EventsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14">
      <SectionHeading
        eyebrow="Plan"
        title="Events"
        description="Full-stack event arrangements — spaces, vendors and run-of-show in one workspace."
      />
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {items.map((i) => (
          <Link
            key={i.title}
            href="/services?category=event-tent"
            className="group flex flex-col rounded-2xl border border-line bg-surface p-6 transition hover:border-brand/40 hover:shadow-card"
          >
            <h3 className="text-xl font-extrabold tracking-tight text-ink transition group-hover:text-brand">
              {i.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{i.body}</p>
            <span className="mt-4 text-sm font-bold text-brand">Explore event services →</span>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-mist p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <p className="font-bold text-ink">Planning something custom?</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Share the date, headcount and venue and our team will help you scope spaces and
            vendors around it.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/services?category=event-tent"
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
          >
            Event services
          </Link>
          <Link
            href="/support"
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Talk to support
          </Link>
        </div>
      </div>
    </main>
  );
}
