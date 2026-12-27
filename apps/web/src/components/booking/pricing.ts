import { validateCoupon } from '@/lib/offers';
import type { PackageId } from './types';

export type PackageOption = {
  id: PackageId;
  name: string;
  multiplier: number;
  popular?: boolean;
  blurb: string;
  includes: string[];
};

export const PACKAGES: PackageOption[] = [
  {
    id: 'basic',
    name: 'Basic',
    multiplier: 1.0,
    blurb: 'Essential scope, done properly',
    includes: [
      'Core service as listed',
      'Standard-duration visit',
      'Materials check & advice',
      'Digital service report',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    multiplier: 1.5,
    popular: true,
    blurb: 'The scope most customers book',
    includes: [
      'Everything in Basic',
      'Extended scope & detailing',
      'Quality-grade supplies',
      'Priority scheduling window',
      '7-day follow-up support',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    multiplier: 2.2,
    blurb: 'Complete care, premium materials',
    includes: [
      'Everything in Standard',
      'Premium materials & products',
      'Senior specialist assigned',
      'Same-day turnaround',
      '30-day workmanship cover',
    ],
  },
];

export function packageLabel(id: PackageId): string {
  return (PACKAGES.find((p) => p.id === id) ?? PACKAGES[0]).name;
}

export function packageUnitPrice(basePrice: number, id: PackageId): number {
  const pkg = PACKAGES.find((p) => p.id === id) ?? PACKAGES[0];
  return Math.round(basePrice * pkg.multiplier);
}

export type AddonOption = {
  id: string;
  label: string;
  price: number;
};

const GENERIC_ADDONS: AddonOption[] = [
  { id: 'deep-scrub', label: 'Deep scrub add-on', price: 299 },
  { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
  { id: 'eco-products', label: 'Eco-friendly products', price: 149 },
  { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
  { id: 'extra-hour', label: 'Extra hour', price: 399 },
];

const CATEGORY_ADDONS: Record<string, AddonOption[]> = {
  'home-cleaning': GENERIC_ADDONS,
  'ac-repair': [
    { id: 'ac-deep-clean', label: 'Anti-fungal AC deep clean', price: 349 },
    { id: 'gas-topup', label: 'Gas refill top-up', price: 499 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'ac-warranty', label: 'Extended 3-month warranty', price: 299 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  electrician: [
    { id: 'extra-point', label: 'Additional switchboard point', price: 249 },
    { id: 'premium-fixtures', label: 'Premium branded fixtures', price: 199 },
    { id: 'safety-audit', label: 'Full safety audit add-on', price: 249 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  plumbing: [
    { id: 'pipe-replacement', label: 'Pipe replacement allowance', price: 349 },
    { id: 'waterproofing', label: 'Waterproofing sealant', price: 299 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  carpenter: [
    { id: 'wood-polish', label: 'Wood polish & finish', price: 399 },
    { id: 'hardware-upgrade', label: 'Hardware upgrade', price: 299 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  painting: [
    { id: 'primer-coat', label: 'Extra primer & putty coat', price: 499 },
    { id: 'premium-paint', label: 'Premium paint upgrade', price: 599 },
    { id: 'furniture-masking', label: 'Furniture masking & cover', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  'beauty-salon': [
    { id: 'product-upgrade', label: 'Premium product upgrade', price: 399 },
    { id: 'extra-stylist', label: 'Extra stylist / assistant', price: 599 },
    { id: 'addon-pedicure', label: 'Add-on pedicure', price: 499 },
    { id: 'eco-products', label: 'Eco-friendly products', price: 149 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
  ],
  cooking: [
    { id: 'extra-course', label: 'Extra course add-on', price: 499 },
    { id: 'premium-ingredients', label: 'Premium ingredient pack', price: 399 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  'appliance-repair': [
    { id: 'appliance-warranty', label: 'Extended 6-month warranty', price: 349 },
    { id: 'genuine-spares', label: 'Genuine spare parts upgrade', price: 299 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  'event-tent': [
    { id: 'extra-lighting', label: 'Extra décor lighting', price: 799 },
    { id: 'backdrop-upgrade', label: 'Stage backdrop upgrade', price: 999 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
  'personal-assistance': [
    { id: 'extra-assistance', label: 'Extended 2-hour assistance', price: 599 },
    { id: 'travel-fare', label: 'Travel fare allowance', price: 149 },
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'eco-supplies', label: 'Eco-friendly supplies', price: 149 },
    { id: 'priority-callback', label: 'Priority callback support', price: 99 },
  ],
  'custom-services': [
    { id: 'priority-slot', label: 'Same-day priority slot', price: 199 },
    { id: 'material-allowance', label: 'Material allowance', price: 499 },
    { id: 'eco-products', label: 'Eco-friendly products', price: 149 },
    { id: 'waste-disposal', label: 'Waste disposal', price: 199 },
    { id: 'extra-hour', label: 'Extra hour', price: 399 },
  ],
};

export function addonsFor(categorySlug?: string | null): AddonOption[] {
  if (categorySlug && CATEGORY_ADDONS[categorySlug]) return CATEGORY_ADDONS[categorySlug];
  return GENERIC_ADDONS;
}

export function couponDiscount(
  code: string | null,
  amount: number,
  categorySlug?: string | null,
): number {
  if (!code) return 0;
  const result = validateCoupon(code, amount, categorySlug);
  return result.ok ? result.discount : 0;
}

export type Totals = {
  unitPrice: number;
  packageTotal: number;
  addonsTotal: number;
  subtotal: number;
  discount: number;
  total: number;
  baseQuote: number;
};

export function computeTotals(opts: {
  basePrice: number;
  quantity: number;
  packageId: PackageId;
  addonOptions: AddonOption[];
  addonIds: string[];
  couponCode?: string | null;
  categorySlug?: string | null;
}): Totals {
  const unitPrice = packageUnitPrice(opts.basePrice, opts.packageId);
  const packageTotal = unitPrice * opts.quantity;
  const addonsTotal = opts.addonOptions
    .filter((a) => opts.addonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const subtotal = packageTotal + addonsTotal;
  const discount = Math.min(couponDiscount(opts.couponCode ?? null, subtotal, opts.categorySlug), subtotal);
  return {
    unitPrice,
    packageTotal,
    addonsTotal,
    subtotal,
    discount,
    total: subtotal - discount,
    baseQuote: opts.basePrice * opts.quantity,
  };
}
