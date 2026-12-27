'use client';

import { useState } from 'react';
import Link from 'next/link';
import { OFFERS, type Offer } from '@/lib/offers';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from '@/components/SectionHeading';
import { cn } from '@/lib/cn';

const TONES: Record<Offer['tone'], { badge: string; code: string; cta: string }> = {
  brand: {
    badge: 'bg-brand text-white',
    code: 'border-brand bg-brand-soft text-brand',
    cta: 'bg-brand text-white hover:bg-brand-dark',
  },
  success: {
    badge: 'bg-success text-white',
    code: 'border-success bg-success/10 text-success',
    cta: 'bg-success text-white hover:opacity-90',
  },
  ink: {
    badge: 'bg-ink text-surface',
    code: 'border-ink bg-mist text-ink',
    cta: 'bg-ink text-surface hover:bg-ink-soft',
  },
};

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back to the legacy path below */
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function CopyButton({ code }: { code: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function onCopy() {
    const ok = await copyToClipboard(code);
    setState(ok ? 'copied' : 'failed');
    window.setTimeout(() => setState('idle'), ok ? 1800 : 2400);
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={state === 'copied' ? `${code} copied to clipboard` : `Copy coupon code ${code}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition',
        state === 'copied'
          ? 'bg-success text-white'
          : state === 'failed'
            ? 'bg-danger text-white'
            : 'border border-line bg-surface text-ink hover:border-brand hover:text-brand',
      )}
    >
      {state === 'copied' ? (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-3.5 w-3.5" aria-hidden>
          <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden>
          <rect x="7" y="7" width="9" height="9" rx="2" />
          <path d="M13 7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2" strokeLinecap="round" />
        </svg>
      )}
      {state === 'copied' ? 'Copied!' : state === 'failed' ? 'Copy failed' : 'Copy code'}
    </button>
  );
}

function OfferBanner({ offer }: { offer: Offer }) {
  const tone = TONES[offer.tone];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface card-hover">
      <div className="relative aspect-[16/9] overflow-hidden bg-cloud">
        <img
          src={offer.image}
          alt={offer.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          width={800}
          height={450}
          loading="lazy"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/5 to-transparent" />
        <span className={cn('absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide shadow-card', tone.badge)}>
          {offer.badge}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-extrabold leading-snug text-ink">{offer.title}</h3>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{offer.subtitle}</p>

        {offer.code ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code
              className={cn(
                'rounded-lg border border-dashed px-3 py-1.5 text-sm font-extrabold tracking-widest',
                tone.code,
              )}
            >
              {offer.code}
            </code>
            <CopyButton code={offer.code} />
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
          <Link
            href={offer.href}
            className={cn('inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition', tone.cta)}
          >
            Claim offer
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5" aria-hidden>
              <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link href="/offers" className="text-xs font-bold text-muted transition hover:text-brand">
            All offers
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PromoBanners() {
  return (
    <section className="page-container pb-14">
      <Reveal>
        <SectionHeading
          eyebrow="Offers"
          title="Deals worth booking this week"
          description="Copy a code at checkout and watch the total drop — offers apply automatically to eligible bookings."
          action={
            <Link
              href="/offers"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
            >
              View all offers
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                <path d="M4 10h11M10.5 5.5L15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          }
        />
      </Reveal>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {OFFERS.map((offer, i) => (
          <Reveal key={offer.id} delay={i * 80} className="h-full">
            <OfferBanner offer={offer} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
