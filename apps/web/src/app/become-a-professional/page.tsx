import type { Metadata } from 'next';
import Link from 'next/link';
import { SectionHeading } from '@/components/SectionHeading';
import { Reveal } from '@/components/Reveal';
import { EarningsCalculator } from './EarningsCalculator';
import { ApplyForm } from './ApplyForm';

export const metadata: Metadata = {
  title: 'Become a Professional',
  description:
    'Join the NeedSpire network — flexible hours, verified badge and steady bookings for home-service professionals.',
};

const BENEFITS = [
  {
    title: 'Steady earnings',
    body: 'Get matched with customers in your area, quote your price and get paid for every completed job — no chasing leads.',
    icon: (
      <path
        d="M12 3v18M7.5 7.5h7a2.75 2.75 0 010 5.5h-5a2.75 2.75 0 000 5.5h7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: 'Flexible hours',
    body: 'Open only the slots you want. Take jobs on weekdays, weekends or evenings — you stay in control of your calendar.',
    icon: (
      <path
        d="M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: 'Verified badge',
    body: 'Complete our verification and carry a trusted badge on your profile — customers book verified professionals first.',
    icon: (
      <path
        d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"
        strokeLinejoin="round"
      />
    ),
  },
];

const STEPS = [
  {
    title: 'Apply',
    body: 'Share your category, experience and contact details — it takes two minutes and costs nothing.',
  },
  {
    title: 'Get verified',
    body: 'Our team reviews your skills and documents, then activates your verified professional profile.',
  },
  {
    title: 'Get bookings',
    body: 'Customers discover you in the catalog, send requests and confirm jobs directly on NeedSpire.',
  },
];

const FAQS = [
  {
    q: 'Does it cost anything to join?',
    a: 'No. Creating a professional profile and applying is completely free. Any platform fee applicable to a job is shown to you before you accept it — there are no hidden charges.',
  },
  {
    q: 'How long does verification take?',
    a: 'Most applications are reviewed within a few working days. If we need extra documents, the support team will reach out on your registered email or phone.',
  },
  {
    q: 'Do I need my own tools and supplies?',
    a: 'For most categories yes — bring the tools your trade requires. For categories where customers provide materials, it is noted on the service listing before you accept.',
  },
  {
    q: 'Can I choose which jobs to take?',
    a: 'Absolutely. Every request is optional. You can accept, quote on or skip any job based on your schedule, distance and price.',
  },
  {
    q: 'When do I get paid?',
    a: 'Payments are released after a job is marked complete. Payout schedules and settlement details are confirmed during onboarding, and you can track every transaction in your professional dashboard.',
  },
];

export default function BecomeAProfessionalPage() {
  return (
    <main className="flex-1">
      <section className="border-b border-line bg-mist">
        <div className="page-container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
              Partner with NeedSpire
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Turn your skill into{' '}
              <span className="text-brand">steady income</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Join thousands of cleaners, technicians, chefs and beauty professionals earning on
              their own schedule with a trusted, verified badge next to their name.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                Apply now — free
              </Link>
              <Link
                href="/support"
                className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                Talk to our team
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted">
              <span className="font-semibold text-ink">Free to join</span>
              <span className="font-semibold text-ink">Verified badge</span>
              <span className="font-semibold text-ink">You pick your hours</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="img-zoom overflow-hidden rounded-3xl border border-line shadow-float">
              <img
                src="/images/pro-team.jpg"
                alt="NeedSpire professionals at work"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-float sm:left-8">
              <img
                src="/images/pro-portrait-1.jpg"
                alt=""
                className="h-12 w-12 rounded-full object-cover"
              />
              <div>
                <p className="flex items-center gap-1 text-sm font-extrabold text-ink">
                  Verified professional
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 text-brand"
                    aria-hidden
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 10-1.4 1.4l2 2a1 1 0 001.4 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </p>
                <p className="text-xs text-muted">Background-checked & skill-verified</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-12 sm:py-16">
        <SectionHeading
          eyebrow="Why join"
          title="Built for professionals, not just platforms"
          description="Everything you need to grow an independent home-service business."
          align="center"
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={i * 80} className="h-full">
              <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card card-hover">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    className="h-6 w-6 text-brand"
                    aria-hidden
                  >
                    {b.icon}
                  </svg>
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-mist">
        <div className="page-container py-12 sm:py-16">
          <SectionHeading
            eyebrow="How it works"
            title="Three steps to your first booking"
            description="From application to verified profile — most partners are live within days."
          />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="earnings" className="page-container scroll-mt-24 py-12 sm:py-16">
        <SectionHeading
          eyebrow="Earnings"
          title="Estimate what you could make"
          description="Move the sliders to match your trade and availability."
        />
        <div className="mt-8">
          <EarningsCalculator />
        </div>
      </section>

      <section className="border-t border-line bg-mist">
        <div className="page-container py-12 sm:py-16">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions, answered"
            description="Everything partners usually ask before applying."
          />
          <div className="mt-8 max-w-3xl space-y-3">
            {FAQS.map((f) => (
              <details
                key={f.q}
                className="group rounded-2xl border border-line bg-surface px-5 py-4 shadow-card open:border-brand/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-extrabold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180"
                    aria-hidden
                  >
                    <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="apply" className="page-container scroll-mt-24 py-12 sm:py-16">
        <SectionHeading
          eyebrow="Apply"
          title="Tell us about yourself"
          description="Fill in the form and our onboarding team will take it from there."
        />
        <div className="mt-8 max-w-3xl">
          <ApplyForm />
        </div>
      </section>

      <section className="page-container pb-16">
        <div className="rounded-3xl border border-line bg-dark-panel px-6 py-10 text-center sm:px-10">
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Prefer to start with an account?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/70">
            Create your account now — you can browse the catalog, and switch to a professional
            profile whenever your application is approved.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              Register
            </Link>
            <Link
              href="/support"
              className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition hover:border-white"
            >
              Contact support
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
