import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(2).max(120),
  phone: z.string().min(8).max(20).optional(),
  organizationName: z.string().min(2).max(120).optional(),
});

export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  slotStart: z.string().datetime(),
  slotEnd: z.string().datetime(),
  address: z.string().min(5).max(400),
  notes: z.string().max(2000).optional(),
  quantity: z.number().int().min(1).default(1),
});

export const createQuoteSchema = z.object({
  bookingId: z.string().min(1),
  items: z
    .array(
      z.object({
        description: z.string().min(1).max(400),
        amount: z.number().nonnegative(),
        quantity: z.number().int().min(1).default(1),
      }),
    )
    .min(1),
  validUntil: z.string().datetime().optional(),
});

export const createSpaceBookingSchema = z.object({
  spaceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().int().min(0).max(23),
  endHour: z.number().int().min(1).max(24),
  guests: z.number().int().min(1).max(10000),
  notes: z.string().max(2000).optional(),
});

export const createTicketSchema = z.object({
  subject: z.string().min(3).max(200),
  body: z.string().min(3).max(5000),
  category: z.string().max(80).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
export type CreateSpaceBookingInput = z.infer<typeof createSpaceBookingSchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
