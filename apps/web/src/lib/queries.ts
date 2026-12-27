import type {
  Paginated,
  ServiceCategoryItem,
  ServiceDetail,
  ServiceItem,
  SpaceItem,
} from './types';
import { apiGet } from './api';
import { servicesFallback, spacesFallback } from './mock-data';
import { CATALOG_CATEGORIES, categoryBySlug, categoryImage, serviceImage } from './catalog';

type RawService = Omit<ServiceItem, 'category' | 'basePrice' | 'image'> & {
  category?: unknown;
  basePrice?: string | number;
  metadata?: unknown;
};

export function normalizeService(s: RawService): ServiceItem {
  const rawCat = s.category;
  let catName: string | null = null;
  let catSlug: string | null = null;
  let catId: string | null = null;

  if (typeof rawCat === 'object' && rawCat !== null) {
    const c = rawCat as { name?: string; slug?: string; id?: string };
    catName = c.name ?? null;
    catSlug = c.slug ?? null;
    catId = c.id ?? null;
  } else if (typeof rawCat === 'string') {
    catName = rawCat;
  }

  if (!catSlug && s.categoryId) {
    catSlug = CATALOG_CATEGORIES.find((c) => c.slug === s.categoryId)?.slug ?? null;
  }

  const item: ServiceItem = {
    ...s,
    basePrice: Number(s.basePrice),
    category: catName,
    categorySlug: catSlug ?? s.categorySlug ?? null,
    categoryId: catId ?? s.categoryId ?? null,
  };
  item.image = serviceImage({
    slug: item.slug,
    categorySlug: item.categorySlug,
    metadata: item.metadata,
  });
  return item;
}

export async function getServices(options: {
  search?: string;
  categorySlug?: string;
  categoryId?: string;
  featured?: boolean;
  limit?: number;
} = {}): Promise<{ data: Paginated<ServiceItem>; live: boolean }> {
  const params = new URLSearchParams();
  params.set('limit', String(options.limit ?? 60));
  if (options.search) params.set('search', options.search);
  if (options.categoryId) params.set('categoryId', options.categoryId);
  if (options.featured) params.set('featured', 'true');

  try {
    const data = await apiGet<Paginated<RawService>>(`/services?${params.toString()}`, 0);
    if (data?.items) {
      let items = data.items.map(normalizeService);
      if (options.categorySlug && !options.categoryId) {
        items = items.filter(
          (s) => s.categorySlug === options.categorySlug || s.category === options.categorySlug,
        );
      }
      return { data: { ...data, items }, live: true };
    }
  } catch {
    /* fallback */
  }

  let items = servicesFallback().items.map((s) => normalizeService(s as unknown as RawService));
  if (options.search) {
    const q = options.search.toLowerCase();
    items = items.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q),
    );
  }
  if (options.categorySlug) {
    items = items.filter((s) => s.categorySlug === options.categorySlug);
  }
  return {
    data: { items, total: items.length, page: 1, limit: items.length, totalPages: 1 },
    live: false,
  };
}

export async function getCategories(): Promise<{
  items: (ServiceCategoryItem & { image: string; description: string })[];
  allItems?: (ServiceCategoryItem & { image: string; description: string })[];
  live: boolean;
}> {
  let live = false;
  let apiItems: ServiceCategoryItem[] = [];
  try {
    const data = await apiGet<{ items: ServiceCategoryItem[] }>('/services/categories', 0);
    if (data && Array.isArray(data.items)) {
      apiItems = data.items;
      live = true;
    }
  } catch {
    /* fallback */
  }

  if (live) {
    const enriched = apiItems.map((c) => {
      const local = categoryBySlug(c.slug);
      return {
        ...c,
        description: c.description || local?.description || '',
        image: c.iconUrl || local?.image || categoryImage(c.slug),
      };
    });

    const subsByParent = new Map<string, (ServiceCategoryItem & { image: string; description: string })[]>();
    for (const item of enriched) {
      if (item.parentId) {
        const list = subsByParent.get(item.parentId) || [];
        list.push(item);
        subsByParent.set(item.parentId, list);
      }
    }

    const mainItems = enriched
      .filter((c) => !c.parentId)
      .map((main) => {
        const children = subsByParent.get(main.id) || [];
        const childServiceCount = children.reduce(
          (sum, ch) => sum + (ch._count?.services ?? 0),
          0,
        );
        return {
          ...main,
          children,
          _count: {
            services: (main._count?.services ?? 0) + childServiceCount,
            children: children.length,
          },
        };
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    return { items: mainItems, allItems: enriched, live: true };
  }

  const fallback = CATALOG_CATEGORIES.map((local, idx) => ({
    id: local.slug,
    name: local.name,
    slug: local.slug,
    description: local.description,
    image: local.image,
    iconUrl: null,
    sortOrder: idx,
    isActive: true,
    children: [],
  }));

  return { items: fallback, allItems: fallback, live: false };
}

export async function getCategoryBySlug(
  slug: string,
): Promise<(ServiceCategoryItem & { image: string; description: string }) | null> {
  const { items } = await getCategories();
  return items.find((c) => c.slug === slug) ?? null;
}

export async function getService(slug: string): Promise<ServiceDetail | null> {
  try {
    const raw = await apiGet<RawService & { reviews?: ServiceDetail['reviews'] }>(
      `/services/${encodeURIComponent(slug)}`,
      30,
    );
    if (raw && raw.id) {
      const item = normalizeService(raw) as ServiceDetail;
      item.reviews = raw.reviews ?? [];
      return item;
    }
  } catch {
    /* fallback below */
  }
  try {
    const page = await getServices();
    const found = page.data.items.find((s) => s.slug === slug || s.id === slug);
    return found ? { ...found, reviews: [] } : null;
  } catch {
    return null;
  }
}

export type HomepageReview = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorName: string;
  serviceTitle: string;
  serviceSlug: string;
};

export async function getHomepageReviews(): Promise<HomepageReview[]> {
  try {
    const { data } = await getServices({ limit: 8 });
    const details = await Promise.all(
      data.items.slice(0, 6).map((s) => getService(s.slug).catch(() => null)),
    );
    const reviews: HomepageReview[] = [];
    for (const detail of details) {
      if (!detail) continue;
      for (const r of detail.reviews || []) {
        if (!r.comment) continue;
        reviews.push({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          authorName: r.author?.name || 'Verified customer',
          serviceTitle: detail.title,
          serviceSlug: detail.slug,
        });
      }
    }
    return reviews.slice(0, 6);
  } catch {
    return [];
  }
}

export async function getSpaces(): Promise<{ data: Paginated<SpaceItem>; live: boolean }> {
  try {
    const data = await apiGet<Paginated<SpaceItem>>('/spaces?limit=20', 30);
    if (data?.items?.length) return { data, live: true };
  } catch {
    /* fallback */
  }
  return { data: spacesFallback(), live: false };
}

export async function getSpace(slug: string): Promise<SpaceItem | null> {
  try {
    const page = await getSpaces();
    return page.data.items.find((s) => s.slug === slug || s.id === slug) ?? null;
  } catch {
    return null;
  }
}
