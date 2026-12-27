import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getSpace } from '@/lib/queries';
import { formatSpaceRate } from '@/components/SpaceCard';
import { AvailabilityPanel } from './AvailabilityPanel';

const getSpaceCached = cache((slug: string) => getSpace(slug));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const space = await getSpaceCached(slug);
  return {
    title: space ? `${space.title} — TOTALCARE` : 'Space — TOTALCARE',
    description: space ? space.description : 'Bookable space on TOTALCARE.',
  };
}

export default async function SpaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const space = await getSpaceCached(slug);
  if (!space) notFound();

  const rates = [
    { label: 'Hourly', value: formatSpaceRate(space.hourlyRate, space.currency), unit: '/ hr' },
    { label: 'Daily', value: formatSpaceRate(space.dailyRate, space.currency), unit: '/ day' },
    { label: 'Capacity', value: `${space.capacity}`, unit: 'guests' },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-14">
      <Link href="/spaces" className="text-sm font-bold text-brand transition hover:underline">
        ← All spaces
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand">
            {space.city}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {space.title}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {space.address}, {space.city}, {space.country}
          </p>
        </div>
        <p className="text-sm font-bold text-brand">
          ★ {space.ratingAvg.toFixed(1)} ({space.ratingCount} reviews)
        </p>
      </div>

      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        {space.description}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {rates.map((r) => (
          <div key={r.label} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{r.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-ink">
              {r.value}
              <span className="text-sm font-normal text-muted"> {r.unit}</span>
            </p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
        Amenities
      </h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {space.amenities.map((a) => (
          <span
            key={a.key}
            className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-muted"
          >
            {a.label}
          </span>
        ))}
      </div>

      <section
        id="availability"
        className="mt-10 scroll-mt-24 rounded-3xl border border-line bg-mist p-4 sm:p-6"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Check availability
        </p>
        <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Pick a date and time
        </h2>
        <p className="mt-1 text-sm text-muted">
          See the day&apos;s slots, then send a request — our team confirms venues personally.
        </p>
        <div className="mt-5">
          <AvailabilityPanel spaceTitle={space.title} spaceSlug={space.slug} />
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/support"
          className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          Ask about this space
        </Link>
        <Link
          href="/spaces"
          className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Browse more spaces
        </Link>
      </div>
    </main>
  );
}
