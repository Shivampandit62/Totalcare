'use client';

import {
  QuickProviderBooking,
  type QuickProviderBookingProps,
} from './booking/QuickProviderBooking';

export type BookingFormProps = QuickProviderBookingProps;

export function BookingForm(props: BookingFormProps) {
  return <QuickProviderBooking {...props} />;
}
