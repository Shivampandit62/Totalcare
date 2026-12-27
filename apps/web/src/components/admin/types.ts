export type AdminTab =
  | 'overview'
  | 'categories'
  | 'bookings'
  | 'users'
  | 'services'
  | 'spaces'
  | 'orders'
  | 'tickets'
  | 'system';

export type AdminStats = {
  users: number;
  services: number;
  spaces: number;
  orders: number;
  bookingsTotal: number;
  capturedRevenue: number;
  openTickets: number;
  activeEvents: number;
  bookingsByStatus?: Record<string, number>;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  roles: string[];
};

export type AdminService = {
  id: string;
  title: string;
  slug: string;
  description: string;
  basePrice: string | number;
  priceUnit: string;
  durationMinutes: number;
  isActive: boolean;
  isFeatured: boolean;
  category?: { id: string; name: string } | null;
  provider?: { displayName: string } | null;
};

export type ServiceCategory = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isActive: boolean;
  sortOrder?: number;
  _count?: { services: number };
  children?: ServiceCategory[];
};

export type AdminBooking = {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  address: string;
  quotedTotal: string | number;
  service?: { title: string } | null;
  customer?: { name: string; email: string } | null;
};

export type AdminSpace = {
  id: string;
  title: string;
  slug: string;
  city: string;
  address: string;
  capacity: number;
  hourlyRate?: string | number | null;
  dailyRate?: string | number | null;
  currency?: string;
  isActive: boolean;
};

export type AdminOrder = {
  id: string;
  number: string;
  status: string;
  totalAmount: string | number;
  createdAt: string;
  customer?: { name: string; email: string } | null;
  items?: { id: string; title: string; quantity: number }[];
};

export type AdminTicket = {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  category?: string | null;
  createdAt: string;
  customer?: { name: string; email: string } | null;
  _count?: { messages: number };
};

export type AdminIntegration = {
  id: string;
  provider: string;
  label: string;
  isActive: boolean;
  hasCredentials: boolean;
  lastSyncAt: string | null;
};

export type AdminSetting = {
  id: string;
  key: string;
  value: unknown;
  group: string;
};

export type AdminAuditLog = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  actor?: { name: string; email: string } | null;
};
