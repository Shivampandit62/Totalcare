import type { Metadata } from 'next';
import Link from 'next/link';
import { SectionHeading } from '@/components/SectionHeading';
import { Reveal } from '@/components/Reveal';
import { COUPONS, OFFERS } from '@/lib/offers';
import type { Coupon, Offer } from '@/lib/offers';
import { categoryName } from '@/lib/catalog';
import { formatDate, money } from '@/lib/format';
import { cn } from '@/lib/cn';
import { CopyButton } from './CopyButton';

export const metadata: Metadata = {
  title: 'Offers & Coupons',
  description:
    'Current NeedSpire offers, coupon codes and how to redeem them on your next booking.',
};

const TONE_BADGE: Record<Offer['tone'], string> = {
  brand: 'bg-brand text-white',
  success: 'bg-success text-white',
  ink: 'bg-ink text-surface',
};

const REDEEM_STEPS = [
  {
    title: 'Pick your service',
    body: 'Browse the catalog and add the services you need to a booking.',
    href: '/services',
    cta: 'Browse services',
  },
  {
    title: 'Apply the code',
    body: 'Enter the coupon code in the booking form before you confirm the slot.',
    href: '/categories',
    cta: 'See categories',
  },
  {
    title: 'Confirm at a lower price',
    body: 'The discount shows up on your booking estimate at checkout, before you pay.',
    href: '/dashboard?tab=bookings',
    cta: 'My bookings',
  },
];

function discountLabel(c: Coupon): string {
  if (c.flat) return `${money(c.flat)} off`;
  if (c.percent) return `${c.percent}% off`;
  return 'Special price';
}

export default function OffersPage() {
  return (
    <main className="flex-1">
      <section className="border-b border-line bg-mist">
        <div className="page-container py-12 sm:py-16">
          <SectionHeading
            eyebrow="Offers"
            title="Offers & coupon codes"
            description="Fresh deals on every category — copy a code, apply it at checkout and watch the estimate drop."
            action={
              <Link
                href="/services"
                className="inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                Book a service
              </Link>
            }
          />
        </div>
      </section>

      <section className="page-container py-12">
        <SectionHeading
          eyebrow="Featured"
          title="This season's best deals"
          description="Banner offers with codes you can copy straight into your booking."
        />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {OFFERS.map((o, i) => (
            <Reveal key={o.id} delay={i * 80} className="h-full">
              <article className="group h-full overflow-hidden rounded-3xl border border-line bg-surface shadow-card card-hover">
                <div className="img-zoom relative aspect-[16/10] overflow-hidden">
                  <img
                    src={o.image}
                    alt={o.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent"
                    aria-hidden
                  />
                  <span
                    className={cn(
                      'absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide',
                      TONE_BADGE[o.tone],
                    )}
                  >
                    {o.badge}
                  </span>
                </div>
                <div className="flex flex-col p-5">
                  <h3 className="text-lg font-extrabold leading-snug text-ink">{o.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{o.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                    {o.code ? (
                      <span className="flex items-center gap-1 rounded-xl border border-dashed border-brand-line bg-brand-soft px-3 py-1.5">
                        <code className="text-sm font-extrabold tracking-wider text-brand">
                          {o.code}
                        </code>
                        <CopyButton code={o.code} />
                      </span>
                    ) : null}
                    <Link
                      href={o.href}
                      className="ml-auto inline-flex min-h-[42px] items-center rounded-full bg-brand px-4 py-2 text-sm font-bold text-white transition active:scale-95 hover:bg-brand-dark lg:min-h-0 lg:active:scale-100"
                    >
                      Grab offer
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-mist">
        <div className="page-container py-12">
          <SectionHeading
            eyebrow="All codes"
            title="Every coupon, in one place"
            description="Minimum bill, validity and terms — all listed up front."
          />
          <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="hidden border-b border-line bg-cloud px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-muted sm:grid sm:grid-cols-12 sm:gap-4">
              <span className="sm:col-span-3">Code</span>
              <span className="sm:col-span-4">Offer</span>
              <span className="sm:col-span-2">Discount</span>
              <span className="sm:col-span-3 sm:text-right">Validity</span>
            </div>
            <div className="divide-y divide-line-soft">
              {COUPONS.map((c) => {
                const expired = new Date(c.expiresOn) < new Date();
                return (
                  <div
                    key={c.code}
                    className="grid gap-3 p-5 sm:grid-cols-12 sm:items-center sm:gap-4"
                  >
                    <div className="sm:col-span-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="rounded-lg border border-dashed border-brand-line bg-brand-soft px-2.5 py-1 text-sm font-extrabold tracking-wider text-brand">
                          {c.code}
                        </code>
                        <CopyButton code={c.code} label="Copy" />
                      </div>
                    </div>
                    <div className="sm:col-span-4">
                      <p className="text-sm font-extrabold text-ink">{c.label}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{c.terms}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-base font-extrabold text-brand">{discountLabel(c)}</p>
                      <p className="text-xs text-muted">Min. bill {money(c.minAmount)}</p>
                    </div>
                    <div className="sm:col-span-3 sm:text-right">
                      <p className="text-xs font-semibold text-muted">
                        Valid till {formatDate(c.expiresOn)}
                      </p>
                      {expired ? (
                        <p className="text-xs font-extrabold text-danger">Expired</p>
                      ) : null}
                      {c.categories?.length ? (
                        <p className="text-xs text-muted">
                          {c.categories.map((s) => categoryName(s)).join(', ')} only
                        </p>
                      ) : null}
                      {c.maxDiscount ? (
                        <p className="text-xs text-muted">Up to {money(c.maxDiscount)} off</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-12">
        <SectionHeading
          eyebrow="Redeem"
          title="How to redeem"
          description="Three steps between you and a discounted booking."
        />
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {REDEEM_STEPS.map((step, i) => (
            <li
              key={step.title}
              className="rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-base font-extrabold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              <Link
                href={step.href}
                className="mt-3 inline-block text-sm font-bold text-brand hover:underline"
              >
                {step.cta} →
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-6 rounded-2xl border border-brand-line bg-brand-soft px-5 py-4 text-sm leading-relaxed text-ink-soft">
          <span className="font-extrabold text-ink">Good to know:</span> coupons apply to the
          booking estimate at checkout — the discounted total is shown before you confirm. One
          coupon per booking, and codes cannot be combined.
        </p>
      </section>

      <section className="page-container pb-16">
        <div className="rounded-3xl border border-line bg-dark-panel px-6 py-10 text-center sm:px-10">
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Ready to use your code?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/70">
            Pick a service, apply your coupon and confirm your slot — discounts appear on the
            estimate instantly.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/services"
              className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              Browse services
            </Link>
            <Link
              href="/dashboard?tab=bookings"
              className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition hover:border-white"
            >
              My bookings
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
