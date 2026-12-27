export type Coupon = {
  code: string;
  label: string;
  description: string;
  /** Percentage discount (0-100) */
  percent?: number;
  /** Flat amount discount in INR */
  flat?: number;
  /** Minimum booking amount (INR) required to apply */
  minAmount: number;
  /** Maximum discount cap in INR */
  maxDiscount?: number;
  /** Only valid for these category slugs (empty = all) */
  categories?: string[];
  /** Short terms shown on the Offers page */
  terms: string;
  expiresOn: string;
};

export type Offer = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  code?: string;
  href: string;
  tone: 'brand' | 'ink' | 'success';
};

export const COUPONS: Coupon[] = [
  {
    code: 'WELCOME20',
    label: '20% off your first booking',
    description: 'New customers save 20% on any service above ₹499.',
    percent: 20,
    minAmount: 499,
    maxDiscount: 500,
    terms: 'Valid for first-time customers. Maximum discount ₹500. One use per account.',
    expiresOn: '2027-03-31',
  },
  {
    code: 'SAVE15',
    label: '15% off orders above ₹999',
    description: 'Save 15% on bookings of ₹999 or more, any category.',
    percent: 15,
    minAmount: 999,
    maxDiscount: 750,
    terms: 'Applicable on all categories. Maximum discount ₹750.',
    expiresOn: '2027-02-28',
  },
  {
    code: 'FLAT300',
    label: '₹300 off above ₹1,499',
    description: 'Flat ₹300 off when your booking crosses ₹1,499.',
    flat: 300,
    minAmount: 1499,
    terms: 'Cannot be combined with other coupons. Minimum bill ₹1,499.',
    expiresOn: '2027-01-31',
  },
  {
    code: 'CLEAN50',
    label: '₹50 off home cleaning',
    description: 'Flat ₹50 off on every home cleaning service.',
    flat: 50,
    minAmount: 299,
    categories: ['home-cleaning'],
    terms: 'Valid on the Home Cleaning category only.',
    expiresOn: '2027-04-30',
  },
  {
    code: 'FIRST10',
    label: '10% off, always',
    description: 'A steady 10% off on every booking above ₹799.',
    percent: 10,
    minAmount: 799,
    maxDiscount: 400,
    terms: 'Repeat use allowed. Maximum discount ₹400 per booking.',
    expiresOn: '2027-06-30',
  },
];

export const OFFERS: Offer[] = [
  {
    id: 'first-booking',
    title: 'Get 20% OFF on your first booking',
    subtitle: 'Use WELCOME20 at checkout on any service above ₹499.',
    badge: 'New customer',
    image: '/images/offer-welcome.jpg',
    code: 'WELCOME20',
    href: '/services',
    tone: 'brand',
  },
  {
    id: 'cleaning-days',
    title: 'Home Cleaning Days — flat ₹50 off',
    subtitle: 'Spotless homes, lighter bills. Code CLEAN50 on cleaning services.',
    badge: 'Limited period',
    image: '/images/offer-cleaning.jpg',
    code: 'CLEAN50',
    href: '/services?category=home-cleaning',
    tone: 'success',
  },
  {
    id: 'big-savings',
    title: 'Save ₹300 on bookings above ₹1,499',
    subtitle: 'Bundle multiple services and apply FLAT300 at checkout.',
    badge: 'Bundle offer',
    image: '/images/offer-savings.jpg',
    code: 'FLAT300',
    href: '/offers',
    tone: 'ink',
  },
];

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number }
  | { ok: false; reason: string };

/**
 * Validates a coupon against a booking amount and category.
 * Discount is capped by the coupon's maxDiscount.
 */
export function validateCoupon(
  rawCode: string,
  amount: number,
  categorySlug?: string | null,
): CouponResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, reason: 'Enter a coupon code' };

  const coupon = COUPONS.find((c) => c.code === code);
  if (!coupon) return { ok: false, reason: 'This coupon code is not valid' };

  if (new Date(coupon.expiresOn) < new Date()) {
    return { ok: false, reason: 'This coupon has expired' };
  }

  if (amount < coupon.minAmount) {
    return {
      ok: false,
      reason: `Add services worth ₹${coupon.minAmount} or more to use ${coupon.code}`,
    };
  }

  if (coupon.categories?.length && categorySlug && !coupon.categories.includes(categorySlug)) {
    return { ok: false, reason: `${coupon.code} works only on ${coupon.categories.join(', ')}` };
  }

  let discount = 0;
  if (coupon.percent) discount = Math.round((amount * coupon.percent) / 100);
  if (coupon.flat) discount = coupon.flat;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, amount);

  return { ok: true, coupon, discount };
}
