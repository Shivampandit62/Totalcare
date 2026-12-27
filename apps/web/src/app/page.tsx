import { RecentlyViewed } from '@/components/RecentlyViewed';
import { CategoryGrid } from '@/components/home/CategoryGrid';
import { Hero } from '@/components/home/Hero';
import { HowItWorks } from '@/components/home/HowItWorks';
import { PromoBanners } from '@/components/home/PromoBanners';
import { SearchBand } from '@/components/home/SearchBand';
import { StatsStrip } from '@/components/home/StatsStrip';
import { TrendingServices } from '@/components/home/TrendingServices';
import { WhyChoose } from '@/components/home/WhyChoose';
import { serviceImage } from '@/lib/catalog';
import { getCategories, getServices } from '@/lib/queries';
import type { ServiceItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

const byRating = (a: ServiceItem, b: ServiceItem) =>
  (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || Number(b.isFeatured) - Number(a.isFeatured);

function imageOf(s: ServiceItem): string {
  return s.image || serviceImage(s);
}

function takeTrending(all: ServiceItem[], count: number): ServiceItem[] {
  const sorted = [...all].sort(byRating);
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

  for (const s of sorted) add(s, true);
  if (picked.length < count) for (const s of sorted) add(s, false);
  return picked;
}

export default async function HomePage() {
  const [{ data: services, live }, { items: categories }] = await Promise.all([
    getServices({ limit: 60 }),
    getCategories(),
  ]);

  const all = services.items;
  const trending = takeTrending(all, 6);

  return (
    <main className="flex-1">
      <Hero />
      <SearchBand categories={categories} />
      <CategoryGrid categories={categories} />
      <PromoBanners />
      <StatsStrip categoryCount={categories.length} />

      <TrendingServices services={trending} live={live} />

      <RecentlyViewed services={all} />

      <WhyChoose />
      <HowItWorks />
    </main>
  );
}
