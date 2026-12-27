export type CatalogCategory = {
  slug: string;
  name: string;
  description: string;
  image: string;
  hint: string;
};

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    slug: 'home-cleaning',
    name: 'Home Cleaning',
    description: 'Deep cleaning, kitchen & bath, sofa and carpet care',
    image: '/images/cleaning.jpg',
    hint: 'cleaning',
  },
  {
    slug: 'ac-repair',
    name: 'AC Repair & Servicing',
    description: 'Installation, gas refill, deep service and repairs',
    image: '/images/ac-repair.jpg',
    hint: 'air conditioner',
  },
  {
    slug: 'electrician',
    name: 'Electrician',
    description: 'Wiring, fans, lights, switchboards and safety checks',
    image: '/images/electrician.jpg',
    hint: 'electrician',
  },
  {
    slug: 'plumbing',
    name: 'Plumbing',
    description: 'Leak repair, tap fitting, drain clearing and installs',
    image: '/images/plumbing.jpg',
    hint: 'plumber',
  },
  {
    slug: 'carpenter',
    name: 'Carpenter',
    description: 'Furniture repair, doors, wardrobes and fittings',
    image: '/images/carpenter.jpg',
    hint: 'carpenter',
  },
  {
    slug: 'painting',
    name: 'Painting',
    description: 'Interior and exterior wall painting with site prep',
    image: '/images/painting.jpg',
    hint: 'painting',
  },
  {
    slug: 'beauty-salon',
    name: 'Beauty & Salon',
    description: 'Hair, skin, makeup and grooming at your home',
    image: '/images/salon.jpg',
    hint: 'salon',
  },
  {
    slug: 'cooking',
    name: 'Cooking Services',
    description: 'Home chefs, meal prep and party cooking',
    image: '/images/cooking.jpg',
    hint: 'cooking',
  },
  {
    slug: 'appliance-repair',
    name: 'Appliance Repair',
    description: 'Washing machine, fridge, TV and small appliances',
    image: '/images/appliance.jpg',
    hint: 'appliance',
  },
  {
    slug: 'event-tent',
    name: 'Event & Tent Arrangement',
    description: 'Tents, stage, lighting and décor for every occasion',
    image: '/images/event.jpg',
    hint: 'event',
  },
  {
    slug: 'personal-assistance',
    name: 'Personal Assistance',
    description: 'Trusted help for errands, care and daily tasks',
    image: '/images/assistance.jpg',
    hint: 'assistance',
  },
  {
    slug: 'custom-services',
    name: 'Other Custom Services',
    description: 'Have a different need? Tell us and we will arrange it',
    image: '/images/home-keys.jpg',
    hint: 'custom',
  },
];

export const POPULAR_SEARCHES = [
  'AC Repair',
  'Home Cleaning',
  'Electrician',
  'Plumbing',
  'Salon at Home',
  'Painting',
  'Carpenter',
  'Appliance Repair',
  'Cooking Services',
  'Event Management',
];

export function categoryBySlug(slug: string | null | undefined): CatalogCategory | undefined {
  if (!slug) return undefined;
  return CATALOG_CATEGORIES.find((c) => c.slug === slug);
}

const CATEGORY_SLUG_IMAGES: Record<string, string> = {
  'moving-logistics': '/images/movers.jpg',
  photography: '/images/photography.jpg',
  wellness: '/images/yoga.jpg',
  catering: '/images/catering.jpg',
  electrical: '/images/electrician-2.jpg',
  'event-planning': '/images/event-2.jpg',
  'home-interior': '/images/home-interior.jpg',
  'wedding-decor': '/images/wedding-decor.jpg',
};

const CATEGORY_KEYWORDS: [RegExp, string][] = [
  [/interior|modular/i, '/images/home-interior.jpg'],
  [/mov|relocat|packer/i, '/images/movers.jpg'],
  [/photograph|camera|photo/i, '/images/photography.jpg'],
  [/wellness|yoga|massage|spa/i, '/images/yoga.jpg'],
  [/cater|buffet|food service/i, '/images/catering.jpg'],
  [/electric|wiring|switchboard/i, '/images/electrician-2.jpg'],
  [/event|tent|stage|decor/i, '/images/event-2.jpg'],
  [/clean/i, '/images/cleaning-2.jpg'],
  [/plumb|leak|drain/i, '/images/plumbing-2.jpg'],
  [/ac\b|air[- ]?condition|cooling/i, '/images/ac-2.jpg'],
  [/carpenter|furniture|wood/i, '/images/carpenter-2.jpg'],
  [/paint/i, '/images/painting-2.jpg'],
  [/salon|beauty|hair|skin/i, '/images/salon-3.jpg'],
  [/cook|chef|meal|kitchen/i, '/images/chef.jpg'],
  [/appliance|fridge|washing|tv/i, '/images/appliance-2.jpg'],
  [/assist|errand|care|nanny/i, '/images/assistance-2.jpg'],
];

export function categoryImage(slug: string | null | undefined): string {
  if (!slug) return '/images/home-keys.jpg';
  const direct = categoryBySlug(slug);
  if (direct) return direct.image;
  if (CATEGORY_SLUG_IMAGES[slug]) return CATEGORY_SLUG_IMAGES[slug];
  const hit = CATEGORY_KEYWORDS.find(([re]) => re.test(slug));
  if (hit) return hit[1];
  return '/images/home-keys.jpg';
}

export function categoryName(slug: string | null | undefined, fallback?: string | null): string {
  if (fallback) return fallback;
  return categoryBySlug(slug)?.name ?? 'Service';
}

const SERVICE_IMAGES: Record<string, string> = {
  'deep-home-cleaning': '/images/cleaning-2.jpg',
  'eco-deep-clean-studio': '/images/cleaning.jpg',
  'emergency-plumbing': '/images/plumbing.jpg',
  'ac-repair-service': '/images/ac-2.jpg',
  'electrician-on-call': '/images/electrician-2.jpg',
  'home-electrical-repair': '/images/electrician-3.jpg',
  'plumbing-leak-repair': '/images/plumbing-2.jpg',
  'carpenter-furniture-repair': '/images/carpenter-2.jpg',
  'interior-wall-painting': '/images/painting-2.jpg',
  'salon-at-home': '/images/salon-3.jpg',
  'hair-styling-at-home': '/images/salon-2.jpg',
  'home-chef-meals': '/images/chef.jpg',
  'party-cooking-service': '/images/cooking-2.jpg',
  'washing-machine-repair': '/images/appliance-2.jpg',
  'fridge-repair': '/images/appliance.jpg',
  'event-photography-4h': '/images/photography.jpg',
  'tent-stage-setup': '/images/event-2.jpg',
  'wedding-decoration': '/images/wedding-decor.jpg',
  'corporate-catering': '/images/catering.jpg',
  'personal-assistant': '/images/assistance-2.jpg',
  'elder-care-companion': '/images/assistance.jpg',
  'moving-crew-2': '/images/movers.jpg',
  'yoga-private': '/images/yoga.jpg',
  'brand-story-session': '/images/photography.jpg',
  'custom-service-request': '/images/home-interior.jpg',
  'home-interior-styling': '/images/home-interior.jpg',
};

const TITLE_KEYWORDS: [RegExp, string][] = [
  [/yoga|wellness|meditation/i, '/images/yoga.jpg'],
  [/movers?|moving|relocation|packers/i, '/images/movers.jpg'],
  [/catering|caterer|buffet/i, '/images/catering.jpg'],
  [/photograph|camera|photo shoot|photoshoot/i, '/images/photography.jpg'],
  [/wedding|mandap|decoration/i, '/images/wedding-decor.jpg'],
  [/deep[- ]?clean|home cleaning|kitchen clean|bathroom clean/i, '/images/cleaning-2.jpg'],
  [/\bac\b|air[- ]?condition/i, '/images/ac-2.jpg'],
  [/plumb|leak|drain|tap|faucet/i, '/images/plumbing-2.jpg'],
  [/electric|wiring|switchboard|fan install/i, '/images/electrician-3.jpg'],
  [/carpenter|furniture|wardrobe|door repair/i, '/images/carpenter-2.jpg'],
  [/paint|wall paint/i, '/images/painting-2.jpg'],
  [/salon|hair|makeup|skin|grooming/i, '/images/salon-3.jpg'],
  [/cook|chef|meal/i, '/images/chef.jpg'],
  [/wash(ing)? machine|fridge|refrigerat|appliance|tv repair/i, '/images/appliance-2.jpg'],
  [/tent|stage|event/i, '/images/event-2.jpg'],
  [/assistant|errand|companion|elder care|nanny/i, '/images/assistance-2.jpg'],
];

export function serviceImage(service: {
  slug?: string;
  title?: string;
  categoryId?: string | null;
  categorySlug?: string | null;
  category?: unknown;
  metadata?: unknown;
}): string {
  const meta = service.metadata as { imageUrl?: string } | null | undefined;
  if (meta && typeof meta.imageUrl === 'string' && meta.imageUrl.startsWith('/')) {
    return meta.imageUrl;
  }
  if (service.slug && SERVICE_IMAGES[service.slug]) return SERVICE_IMAGES[service.slug];

  const haystack = `${service.slug ?? ''} ${service.title ?? ''}`;
  const keywordHit = TITLE_KEYWORDS.find(([re]) => re.test(haystack));
  if (keywordHit) return keywordHit[1];

  const rawCat = service.category;
  const catObjectSlug =
    typeof rawCat === 'object' && rawCat !== null
      ? ((rawCat as { slug?: string }).slug ?? null)
      : null;
  const catString = typeof rawCat === 'string' ? rawCat : null;

  const slug = service.categorySlug || catObjectSlug || catString;
  if (!slug) return '/images/home-keys.jpg';

  const bySlug = categoryBySlug(slug);
  if (bySlug) return bySlug.image;

  const byName = CATALOG_CATEGORIES.find(
    (c) => c.name.toLowerCase() === slug.toLowerCase(),
  );
  return byName?.image ?? '/images/home-keys.jpg';
}
