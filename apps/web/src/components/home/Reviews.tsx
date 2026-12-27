import Link from 'next/link';
import { Reveal } from '@/components/Reveal';
import { StarRating } from '@/components/StarRating';
import { serviceImage } from '@/lib/catalog';
import { initials } from '@/lib/format';
import type { HomepageReview } from '@/lib/queries';

type ShownReview = HomepageReview & { image: string | null };

function pickReviews(reviews: HomepageReview[]): ShownReview[] {
  const seenSlugs = new Set<string>();
  const seenImages = new Set<string>();
  const picked: ShownReview[] = [];

  for (const r of reviews) {
    if (picked.length >= 6) break;
    if (seenSlugs.has(r.serviceSlug)) continue;
    seenSlugs.add(r.serviceSlug);

    const image = serviceImage({ slug: r.serviceSlug, title: r.serviceTitle });
    const uniqueImage = seenImages.has(image) ? null : image;
    if (uniqueImage) seenImages.add(uniqueImage);

    picked.push({ ...r, image: uniqueImage });
  }

  return picked;
}

function AggregateCard() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-card">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-lg font-extrabold text-white">
        4.8
      </span>
      <div className="min-w-0">
        <StarRating rating={4.8} size="md" />
        <p className="mt-0.5 text-sm font-extrabold text-ink">12k+ verified bookings</p>
        <p className="text-xs text-muted">Average rating across completed jobs</p>
      </div>
    </div>
  );
}

export function Reviews({ reviews }: { reviews: HomepageReview[] }) {
  const shown = pickReviews(reviews);

  return (
    <section className="bg-cloud py-14">
      <div className="page-container">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Customer reviews</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                What customers say after a booking
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                Reviews are published only from completed bookings on the platform — every rating
                below comes from a real job.
              </p>
            </div>
            <AggregateCard />
          </div>
        </Reveal>

        {shown.length ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((r, i) => (
              <Reveal key={r.id} delay={(i % 3) * 70}>
                <figure className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                  {r.image ? (
                    <div className="relative h-28 overflow-hidden bg-mist">
                      <img
                        src={r.image}
                        alt={r.serviceTitle}
                        className="h-full w-full object-cover"
                        width={640}
                        height={256}
                        loading="lazy"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-extrabold text-brand shadow-card">
                        Verified booking
                      </span>
                    </div>
                  ) : null}

                  <div className="flex flex-1 flex-col p-5">
                    <StarRating rating={r.rating} size="md" />
                    <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">
                      “{r.comment}”
                    </blockquote>
                    <figcaption className="mt-4 flex items-center gap-3 border-t border-line-soft pt-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand">
                        {initials(r.authorName)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-extrabold text-ink">{r.authorName}</span>
                        <Link
                          href={`/services/${r.serviceSlug}`}
                          className="block truncate text-xs text-brand hover:underline"
                        >
                          {r.serviceTitle}
                        </Link>
                      </span>
                    </figcaption>
                  </div>
                </figure>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">No reviews published yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Customer reviews appear here once bookings are completed and approved on the platform.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
