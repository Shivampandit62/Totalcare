import { BookingStatus, PaymentStatus, QuoteStatus, RoleName, TicketStatus } from '@totalcare/shared';

describe('shared enums', () => {
  it('defines booking lifecycle statuses', () => {
    expect(BookingStatus.PENDING).toBe('PENDING');
    expect(BookingStatus.CONFIRMED).toBe('CONFIRMED');
    expect(BookingStatus.COMPLETED).toBe('COMPLETED');
    expect(BookingStatus.CANCELLED).toBe('CANCELLED');
  });

  it('defines payment statuses', () => {
    expect(PaymentStatus.PENDING).toBe('PENDING');
    expect(PaymentStatus.CAPTURED).toBe('CAPTURED');
    expect(PaymentStatus.REFUNDED).toBe('REFUNDED');
  });

  it('defines quote statuses', () => {
    expect(QuoteStatus.DRAFT).toBe('DRAFT');
    expect(QuoteStatus.SENT).toBe('SENT');
    expect(QuoteStatus.ACCEPTED).toBe('ACCEPTED');
    expect(QuoteStatus.REJECTED).toBe('REJECTED');
    expect(QuoteStatus.EXPIRED).toBe('EXPIRED');
  });

  it('defines ticket statuses', () => {
    expect(TicketStatus.OPEN).toBe('OPEN');
    expect(TicketStatus.CLOSED).toBe('CLOSED');
  });

  it('defines all five roles', () => {
    const roles = Object.values(RoleName);
    expect(roles).toEqual(
      expect.arrayContaining([
        'SUPER_ADMIN',
        'ORG_ADMIN',
        'STAFF',
        'PROVIDER',
        'CUSTOMER',
      ]),
    );
    expect(roles).toHaveLength(5);
  });
});
