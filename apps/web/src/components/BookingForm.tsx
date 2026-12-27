'use client';

import { BookingWizard, type BookingWizardProps } from './booking/BookingWizard';

export type BookingFormProps = BookingWizardProps;

export function BookingForm(props: BookingFormProps) {
  return <BookingWizard {...props} />;
}
