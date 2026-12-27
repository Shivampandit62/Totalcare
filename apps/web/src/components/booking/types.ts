export type PackageId = 'basic' | 'standard' | 'premium';

export type PaymentMethod = 'upi' | 'card' | 'cash';

export type WizardState = {
  quantity: number;
  packageId: PackageId;
  addons: string[];
  date: string;
  time: string;
  address: string;
  notes: string;
  providerProfileId: string | null;
  providerName: string | null;
  couponInput: string;
  appliedCoupon: string | null;
  paymentMethod: PaymentMethod;
};

export type SetState = <K extends keyof WizardState>(key: K, value: WizardState[K]) => void;

export const STEP_LABELS = [
  'Service',
  'Package',
  'Add-ons',
  'Date',
  'Time',
  'Address',
  'Provider',
  'Coupon',
  'Payment',
  'Confirmed',
] as const;
