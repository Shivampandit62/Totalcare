import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getService, getServices } from '@/lib/queries';
import { formatDate, formatDuration, initials, money } from '@/lib/format';
import { categoryName, serviceImage } from '@/lib/catalog';
import { StarRating } from '@/components/StarRating';
import { ServiceCard } from '@/components/ServiceCard';
import { BookingForm } from '@/components/BookingForm';
import { MobileBookingBar, ProviderAvatar } from '@/components/ServiceDetail';
import type { ServiceItem, ServiceMetadata } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getService(slug);
  return {
    title: service ? `${service.title} — TOTALCARE` : 'Service — TOTALCARE',
    description: service?.description,
  };
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <circle cx="10" cy="10" r="7.2" />
      <path d="M10 6v4.2l2.8 1.7" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 4.5L6.5 10l5.5 5.5" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <path d="M10 4.5v11M4.5 10h11" />
    </svg>
  );
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) notFound();

  const image = service.image || serviceImage(service);
  const meta: ServiceMetadata | null = service.metadata ?? null;
  const includes = meta?.includes?.length ? meta.includes : null;
  const excludes = meta?.excludes?.length ? meta.excludes : null;
  const faqs = meta?.faqs?.length ? meta.faqs : null;
  const reviews = service.reviews ?? [];
  const rating = service.ratingAvg ?? 0;
  const ratingCount = service.ratingCount ?? 0;
  const catName = categoryName(service.categorySlug, service.category);
  const provider = service.providerProfile ?? null;
  const providerName = provider?.user?.name || provider?.displayName || 'Totalcare Professional';

  let related: ServiceItem[] = [];
  if (service.categorySlug) {
    const page = await getServices({ categorySlug: service.categorySlug, limit: 60 });
    related = page.data.items.filter((item) => item.id !== service.id).slice(0, 4);
  }

  const categoryHref = service.categorySlug ? `/services?category=${service.categorySlug}` : '/services';

  return (
    <main className="flex-1">
      {/* Breadcrumb */}
      <div className="page-container pt-5 sm:pt-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/services"
            className="group inline-flex items-center gap-1.5 font-bold text-muted transition hover:text-brand"
          >
            <ChevronLeftIcon className="h-4 w-4 transition group-hover:-translate-x-0.5" />
            All services
          </Link>
          <span aria-hidden className="text-line">
            /
          </span>
          {service.categorySlug ? (
            <Link
              href={categoryHref}
              className="rounded-full bg-brand-soft px-3 py-1 text-xs font-extrabold text-brand transition hover:bg-brand hover:text-white"
            >
              {catName}
            </Link>
          ) : (
            <span className="rounded-full bg-cloud px-3 py-1 text-xs font-extrabold text-ink-soft">
              {catName}
            </span>
          )}
        </nav>
      </div>

      {/* Hero */}
      <div className="page-container mt-4">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-cloud">
          <div className="aspect-[16/9] sm:aspect-[2/1] lg:aspect-[21/9]">
            <img src={image} alt={service.title} className="h-full w-full object-cover" />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 via-ink/25 to-transparent p-4 sm:p-6">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-extrabold text-ink shadow-card">
                <ClockIcon className="h-3.5 w-3.5 text-brand" />
                {formatDuration(service.durationMinutes)}
              </span>
              <span className="inline-flex items-center rounded-full bg-surface/95 px-3 py-1.5 shadow-card">
                <StarRating rating={rating} count={ratingCount} />
              </span>
              <span className="rounded-full bg-surface/95 px-3 py-1.5 text-xs font-extrabold text-ink shadow-card">
                {catName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Title block */}
      <div className="page-container mt-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {service.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <StarRating rating={rating} count={ratingCount} size="md" />
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="h-4 w-4" />
                {formatDuration(service.durationMinutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="h-4 w-4 text-success" />
                Verified professionals
              </span>
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {service.description}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-line bg-mist px-5 py-4 sm:text-right">
            <p className="text-xs text-muted">Starts at</p>
            <p className="mt-1 text-2xl font-extrabold text-ink">
              {money(service.basePrice)}
              <span className="text-sm font-semibold text-muted"> / {service.priceUnit}</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">Final quote confirmed by your provider</p>
          </div>
        </div>
      </div>

      {/* Content + sticky booking card */}
      <div className="page-container mt-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            {/* Provider */}
            <section className="rounded-3xl border border-line bg-mist p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Your professional
              </p>
              <div className="mt-4 flex items-start gap-4">
                <ProviderAvatar name={providerName} className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-extrabold text-ink">{providerName}</p>
                    {provider?.verifiedAt ? (
                      <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-success">
                        Verified
                      </span>
                    ) : null}
                  </div>
                  {provider?.headline ? (
                    <p className="mt-0.5 text-sm text-muted">{provider.headline}</p>
                  ) : null}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                    {provider && provider.yearsExp != null ? (
                      <span className="font-semibold">{provider.yearsExp}+ years experience</span>
                    ) : null}
                    {provider && provider.ratingAvg != null ? (
                      <StarRating
                        rating={provider.ratingAvg}
                        count={provider.ratingCount ?? 0}
                      />
                    ) : null}
                    {provider?.user?.name ? (
                      <span className="truncate">Account · {provider.user.name}</span>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>

            {/* Includes / excludes */}
            {includes || excludes ? (
              <section>
                <h2 className="text-lg font-extrabold text-ink sm:text-xl">
                  {includes ? "What's included" : "What's not covered"}
                </h2>
                <div
                  className={`mt-4 grid gap-4 ${includes && excludes ? 'sm:grid-cols-2' : ''}`}
                >
                  {includes ? (
                    <div className="rounded-3xl border border-line bg-surface p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-success">
                        Included
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {includes.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-sm leading-snug text-ink-soft"
                          >
                            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {excludes ? (
                    <div className="rounded-3xl border border-line bg-surface p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-danger">
                        Not included
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {excludes.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-sm leading-snug text-ink-soft"
                          >
                            <XIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* FAQs */}
            {faqs ? (
              <section>
                <h2 className="text-lg font-extrabold text-ink sm:text-xl">
                  Frequently asked questions
                </h2>
                <div className="mt-4 divide-y divide-line-soft overflow-hidden rounded-3xl border border-line bg-surface">
                  {faqs.map((faq) => (
                    <details key={faq.q} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold text-ink transition hover:bg-mist [&::-webkit-details-marker]:hidden">
                        <span>{faq.q}</span>
                        <span
                          aria-hidden
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cloud text-muted transition group-open:rotate-45"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </span>
                      </summary>
                      <p className="px-5 pb-4 text-sm leading-relaxed text-muted">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Reviews */}
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand">Reviews</p>
                  <h2 className="mt-1.5 text-lg font-extrabold text-ink sm:text-xl">
                    What customers say
                  </h2>
                </div>
                {ratingCount > 0 ? (
                  <StarRating rating={rating} count={ratingCount} size="md" />
                ) : null}
              </div>

              {reviews.length === 0 ? (
                <div className="mt-4 rounded-3xl border border-dashed border-line bg-mist p-8 text-center">
                  <p className="text-sm font-extrabold text-ink">No reviews yet</p>
                  <p className="mt-1 text-sm text-muted">
                    Reviews appear after your first completed booking — be the first one.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-4">
                  {reviews.map((review) => (
                    <li
                      key={review.id}
                      className="rounded-2xl border border-line bg-surface p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand">
                            {initials(review.author?.name || 'Guest')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">
                              {review.author?.name || 'Verified customer'}
                            </p>
                            <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
                          </div>
                        </div>
                        <StarRating rating={review.rating} />
                      </div>
                      {review.comment ? (
                        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                          {review.comment}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Sticky booking card (desktop) */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl border border-line bg-surface p-5 shadow-card">
              <p className="text-xs text-muted">Starts at</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">
                {money(service.basePrice)}
                <span className="text-sm font-semibold text-muted"> / {service.priceUnit}</span>
              </p>
              <dl className="mt-4 space-y-2.5 border-t border-line-soft pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Duration</dt>
                  <dd className="font-bold text-ink">
                    {formatDuration(service.durationMinutes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Category</dt>
                  <dd className="truncate font-bold text-ink">{catName}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Rating</dt>
                  <dd>
                    <StarRating rating={rating} count={ratingCount} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Professional</dt>
                  <dd className="truncate font-bold text-ink">{providerName}</dd>
                </div>
              </dl>
              <a
                href="#booking"
                className="mt-5 block rounded-full bg-brand px-5 py-3 text-center text-sm font-bold text-white shadow-card transition hover:bg-brand-dark"
              >
                Book this service
              </a>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
                You&apos;ll get a provider confirmation before the visit.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Booking wizard */}
      <div className="page-container mt-10">
        <section
          id="booking"
          className="scroll-mt-24 rounded-3xl border border-line bg-mist p-4 sm:p-6 lg:p-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Book this service
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Reserve in a few steps
              </h2>
            </div>
            <p className="hidden text-sm text-muted sm:block">
              Package, add-ons, slot and payment — all in one place.
            </p>
          </div>

          <BookingForm
            serviceId={service.id}
            serviceTitle={service.title}
            basePrice={service.basePrice}
            slug={service.slug}
            categorySlug={service.categorySlug}
            categoryName={catName}
            image={image}
            durationMinutes={service.durationMinutes}
            ratingAvg={rating}
            ratingCount={ratingCount}
          />
        </section>
      </div>

      {/* Related services */}
      {related.length > 0 ? (
        <div className="page-container mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                You may also like
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                More in {catName}
              </h2>
            </div>
            <Link
              href={categoryHref}
              className="text-sm font-bold text-brand transition hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {related.map((item) => (
              <ServiceCard key={item.id} service={item} />
            ))}
          </div>
        </div>
      ) : null}

      <MobileBookingBar price={service.basePrice} unit={service.priceUnit} />
    </main>
  );
}
