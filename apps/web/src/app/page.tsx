import Link from 'next/link';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { Reveal } from '@/components/Reveal';
import { CategoryGrid } from '@/components/home/CategoryGrid';
import { Hero } from '@/components/home/Hero';
import { HowItWorks } from '@/components/home/HowItWorks';
import { LocationBar } from '@/components/home/LocationBar';
import { PopularServices } from '@/components/home/PopularServices';
import { PromoBanners } from '@/components/home/PromoBanners';
import { RecommendedServices } from '@/components/home/RecommendedServices';
import { Reviews } from '@/components/home/Reviews';
import { SearchBand } from '@/components/home/SearchBand';
import { StatsStrip } from '@/components/home/StatsStrip';
import { TrendingServices } from '@/components/home/TrendingServices';
import { WhyChoose } from '@/components/home/WhyChoose';
import { serviceImage } from '@/lib/catalog';
import { getCategories, getHomepageReviews, getServices } from '@/lib/queries';
import type { ServiceItem } from '@/lib/types';

const byRating = (a: ServiceItem, b: ServiceItem) =>
  (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || Number(b.isFeatured) - Number(a.isFeatured);

const byFeaturedRating = (a: ServiceItem, b: ServiceItem) =>
  Number(b.isFeatured) - Number(a.isFeatured) || (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0);

function imageOf(s: ServiceItem): string {
  return s.image || serviceImage(s);
}

type Picker = {
  picked: ServiceItem[];
  seenIds: Set<string>;
  seenImages: Set<string>;
  add: (s: ServiceItem, requireFreshImage: boolean) => void;
};

function createPicker(count: number): Picker {
  const picked: ServiceItem[] = [];
  const seenIds = new Set<string>();
  const seenImages = new Set<string>();

  const add = (s: ServiceItem, requireFreshImage: boolean) => {
    if (picked.length >= count || seenIds.has(s.id)) return;
    if (requireFreshImage && seenImages.has(imageOf(s))) return;
    picked.push(s);
    seenIds.add(s.id);
    seenImages.add(imageOf(s));
  };

  return { picked, seenIds, seenImages, add };
}

function take(
  all: ServiceItem[],
  used: Set<string>,
  count: number,
  sorter: (a: ServiceItem, b: ServiceItem) => number,
): ServiceItem[] {
  const sorted = [...all].sort(sorter);
  const { picked, add } = createPicker(count);

  for (const s of sorted) {
    if (used.has(s.id)) continue;
    add(s, true);
  }
  if (picked.length < count) for (const s of sorted) add(s, true);
  if (picked.length < count) for (const s of sorted) add(s, false);

  for (const s of picked) used.add(s.id);
  return picked;
}

function takeSpread(all: ServiceItem[], used: Set<string>, count: number): ServiceItem[] {
  const sorted = [...all].sort(byRating);
  const byCategory = new Map<string, ServiceItem[]>();

  for (const s of sorted) {
    const key = s.categorySlug || s.category || 'other';
    const bucket = byCategory.get(key);
    if (bucket) bucket.push(s);
    else byCategory.set(key, [s]);
  }

  const queues = [...byCategory.values()].map((q) => q.filter((s) => !used.has(s.id)));
  const { picked, add } = createPicker(count);

  let i = 0;
  while (picked.length < count && queues.some((q) => q.length > 0)) {
    const queue = queues[i % queues.length];
    i += 1;
    const next = queue.shift();
    if (next) add(next, true);
  }
  if (picked.length < count) for (const s of sorted) add(s, true);
  if (picked.length < count) for (const s of sorted) add(s, false);

  for (const s of picked) used.add(s.id);
  return picked;
}

function planCounts(n: number): { trending: number; recommended: number; popular: number } {
  if (n >= 16) return { trending: 6, recommended: 4, popular: 6 };
  const trending = Math.min(6, Math.ceil(n / 3));
  const recommended = Math.min(4, Math.floor(n / 3));
  const popular = Math.max(0, Math.min(6, n - trending - recommended));
  return { trending, recommended, popular };
}

export default async function HomePage() {
  const [{ data: services, live }, { items: categories }, reviews] = await Promise.all([
    getServices({ limit: 60 }),
    getCategories(),
    getHomepageReviews(),
  ]);

  const all = services.items;
  const used = new Set<string>();
  const counts = planCounts(all.length);

  const popular = take(all, used, counts.popular, byFeaturedRating);
  const trending = take(all, used, counts.trending, byRating);
  const recommended = takeSpread(all, used, counts.recommended);

  return (
    <main className="flex-1">
      <Hero />
      <LocationBar />
      <SearchBand />
      <CategoryGrid categories={categories} />
      <PromoBanners />
      <StatsStrip />

      <TrendingServices services={trending} live={live} />
      <RecommendedServices services={recommended} />
      <PopularServices services={popular} live={live} />

      <RecentlyViewed services={all} />

      <Reviews reviews={reviews} />
      <WhyChoose />
      <HowItWorks />

      {/* ── Final CTA ────────────────────────────────────────── */}
      <section className="page-container py-14">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand px-7 py-12 text-center sm:px-12">
            <div
              aria-hidden
              className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/10"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-white/10"
            />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready to get things done?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Create a free account and book your first service — pick a slot, confirm the
                address and track everything from your dashboard. New customers save 20% on their
                first booking.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/register"
                  className="rounded-full bg-white px-7 py-3.5 text-sm font-extrabold text-brand transition hover:bg-brand-soft"
                >
                  Create account
                </Link>
                <Link
                  href="/services"
                  className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-white/10"
                >
                  Browse services
                </Link>
                <Link
                  href="/offers"
                  className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-white/10"
                >
                  See all offers
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
