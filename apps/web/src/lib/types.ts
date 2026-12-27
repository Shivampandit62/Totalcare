export type ServiceCategoryItem = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconUrl?: string | null;
  parentId?: string | null;
  parent?: { id: string; name: string; slug: string } | null;
  children?: ServiceCategoryItem[];
  sortOrder?: number;
  isActive?: boolean;
  _count?: { services: number; children?: number };
};

export type ServiceReview = {
  id: string;
  rating: number;
  comment?: string | null;
  reply?: string | null;
  createdAt: string;
  author?: { id: string; name: string; avatarUrl?: string | null } | null;
};

export type ServiceItem = {
  id: string;
  title: string;
  slug: string;
  description: string;
  basePrice: number;
  priceUnit: string;
  durationMinutes: number | null;
  isFeatured: boolean;
  isActive?: boolean;
  categoryId?: string | null;
  category?: string | null;
  categorySlug?: string | null;
  image?: string;
  ratingAvg?: number;
  ratingCount?: number;
  providerName?: string | null;
  metadata?: ServiceMetadata | null;
};

export type ServiceMetadata = {
  imageUrl?: string;
  includes?: string[];
  excludes?: string[];
  addons?: { name: string; price: number }[];
  faqs?: { q: string; a: string }[];
};

export type ServiceDetail = ServiceItem & {
  category?: string | null;
  categorySlug?: string | null;
  reviews?: ServiceReview[];
  providerProfile?: {
    id: string;
    displayName: string;
    headline?: string | null;
    yearsExp?: number | null;
    ratingAvg?: number;
    ratingCount?: number;
    verifiedAt?: string | null;
    user?: { id: string; name: string; avatarUrl?: string | null };
  } | null;
};

export type SpaceItem = {
  id: string;
  title: string;
  slug: string;
  description: string;
  address: string;
  city: string;
  country: string;
  capacity: number;
  hourlyRate: number | null;
  dailyRate: number | null;
  currency: string;
  ratingAvg: number;
  ratingCount: number;
  amenities: { key: string; label: string }[];
  isFeatured: boolean;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};
