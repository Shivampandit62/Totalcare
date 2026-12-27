import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@127.0.0.1:5433/postgres',
});
const prisma = new PrismaClient({ adapter });

const ROLES = [
  { name: 'SUPER_ADMIN' as const, description: 'Full system access' },
  { name: 'ORG_ADMIN' as const, description: 'Organization administrator' },
  { name: 'STAFF' as const, description: 'Organization staff member' },
  { name: 'PROVIDER' as const, description: 'Service or space provider' },
  { name: 'CUSTOMER' as const, description: 'Default customer' },
];

const PERMISSIONS = [
  'service.create',
  'service.update',
  'service.delete',
  'booking.create',
  'booking.update',
  'booking.cancel',
  'quote.create',
  'quote.send',
  'quote.respond',
  'payment.capture',
  'payment.refund',
  'space.create',
  'space.update',
  'event.create',
  'event.update',
  'order.create',
  'order.update',
  'ticket.respond',
  'admin.stats',
  'admin.settings',
  'admin.audit',
];

const CATEGORIES = [
  { name: 'Home Cleaning', slug: 'home-cleaning', description: 'Residential and office cleaning services' },
  { name: 'Plumbing', slug: 'plumbing', description: 'Repairs, installs and maintenance' },
  { name: 'Electrical', slug: 'electrical', description: 'Wiring, fixtures and repairs' },
  { name: 'Moving & Logistics', slug: 'moving-logistics', description: 'Local and long-distance moving' },
  { name: 'Event Planning', slug: 'event-planning', description: 'Full-service event coordination' },
  { name: 'Photography', slug: 'photography', description: 'Events, products and portraits' },
  { name: 'Catering', slug: 'catering', description: 'Meals for events and gatherings' },
  { name: 'Wellness', slug: 'wellness', description: 'Massage, yoga and personal care' },
];

const SPACES = [
  {
    title: 'The Loft at Downtown',
    slug: 'loft-downtown',
    description: 'Industrial-chic loft with exposed brick, 20ft ceilings and golden-hour light. Perfect for launches, workshops and photo shoots.',
    address: '214 Mercer Street',
    city: 'New York',
    capacity: 80,
    hourlyRate: 145,
    amenities: [
      { key: 'wifi', label: 'Gigabit Wi-Fi' },
      { key: 'projector', label: '4K Projector' },
      { key: 'kitchen', label: 'Catering Kitchen' },
      { key: 'parking', label: 'Street Parking' },
    ],
  },
  {
    title: 'Garden Courtyard Pavilion',
    slug: 'garden-courtyard',
    description: 'Open-air pavilion surrounded by mature gardens. String lights, stone flooring and a covered stage area.',
    address: '88 Willow Lane',
    city: 'Austin',
    capacity: 120,
    hourlyRate: 95,
    amenities: [
      { key: 'stage', label: 'Covered Stage' },
      { key: 'restrooms', label: 'Restrooms' },
      { key: 'power', label: 'Power Grid' },
      { key: 'shade', label: 'Shade Sails' },
    ],
  },
  {
    title: 'Studio Nine — Daylight Loft',
    slug: 'studio-nine',
    description: 'North-facing photography studio with cyclorama wall, grip gear and a client lounge.',
    address: '9 Harbor Way',
    city: 'Los Angeles',
    capacity: 30,
    hourlyRate: 110,
    amenities: [
      { key: 'cyclorama', label: 'Cyclorama Wall' },
      { key: 'grip', label: 'Grip Package' },
      { key: 'makeup', label: 'Makeup Station' },
      { key: 'wifi', label: 'Wi-Fi' },
    ],
  },
];

const SERVICES = [
  {
    title: 'Deep Home Cleaning',
    slug: 'deep-home-cleaning',
    description: 'Full-property deep clean: kitchen, baths, floors, windows and detail work. Supplies included.',
    basePrice: 180,
    priceUnit: 'visit',
    durationMinutes: 240,
    categorySlug: 'home-cleaning',
  },
  {
    title: 'Emergency Plumbing Callout',
    slug: 'emergency-plumbing',
    description: 'Licensed plumber at your door within 60 minutes. Leak repair, drain clearing, fixture swaps.',
    basePrice: 120,
    priceUnit: 'visit',
    durationMinutes: 90,
    categorySlug: 'plumbing',
  },
  {
    title: 'Event Photography — 4 Hours',
    slug: 'event-photography-4h',
    description: 'Four hours of coverage, 300+ edited images, online gallery within 72 hours.',
    basePrice: 650,
    priceUnit: 'event',
    durationMinutes: 240,
    categorySlug: 'photography',
  },
  {
    title: 'Corporate Catering — Per Head',
    slug: 'corporate-catering',
    description: 'Seasonal menus for meetings and launches. Dietary options included. Min 10 guests.',
    basePrice: 32,
    priceUnit: 'person',
    durationMinutes: null,
    categorySlug: 'catering',
  },
  {
    title: 'Moving Crew — 2 Movers + Truck',
    slug: 'moving-crew-2',
    description: 'Two professional movers and a covered truck. Hourly, 3-hour minimum.',
    basePrice: 160,
    priceUnit: 'hour',
    durationMinutes: 180,
    categorySlug: 'moving-logistics',
  },
  {
    title: 'Yoga Private Session',
    slug: 'yoga-private',
    description: 'One-on-one yoga instruction at your home or studio. All levels welcome.',
    basePrice: 90,
    priceUnit: 'session',
    durationMinutes: 60,
    categorySlug: 'wellness',
  },
];

async function main() {
  console.log('[seed] starting…');

  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }
  console.log('[seed] roles ok');

  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key.replace(/\./g, ' ') },
    });
  }

  const allPerms = await prisma.permission.findMany();
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id },
    });
  }
  console.log('[seed] permissions ok');

  for (const cat of CATEGORIES) {
    await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
  }
  console.log('[seed] categories ok');

  const adminEmail = 'admin@needspire.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('Admin123!', 10);
    const orgRole = await prisma.role.findUniqueOrThrow({ where: { name: 'ORG_ADMIN' } });
    const org = await prisma.organization.create({
      data: { name: 'NeedSpire HQ', slug: 'needspire-hq' },
    });
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        name: 'NeedSpire Admin',
        organizationId: org.id,
        emailVerified: new Date(),
        roles: { create: [{ roleId: orgRole.id }] },
      },
    });
    console.log('[seed] admin user created (admin@needspire.com / Admin123!)');
  }

  const providerEmail = 'provider@totalcare.io';
  const existingProvider = await prisma.user.findUnique({ where: { email: providerEmail } });
  if (!existingProvider) {
    const passwordHash = await bcrypt.hash('Provider123!', 10);
    const providerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'PROVIDER' } });
    const user = await prisma.user.create({
      data: {
        email: providerEmail,
        passwordHash,
        name: 'Ava Provider',
        emailVerified: new Date(),
        roles: { create: [{ roleId: providerRole.id }] },
      },
    });
    const profile = await prisma.providerProfile.create({
      data: {
        userId: user.id,
        displayName: 'Ava Provider',
        headline: 'Multi-discipline event & home services',
        bio: 'Eight years delivering cleaning, event and logistics work across three cities.',
        yearsExp: 8,
        verifiedAt: new Date(),
      },
    });
    const cleaningCat = await prisma.serviceCategory.findUnique({ where: { slug: 'home-cleaning' } });
    const photoCat = await prisma.serviceCategory.findUnique({ where: { slug: 'photography' } });
    await prisma.service.createMany({
      data: [
        {
          providerProfileId: profile.id,
          categoryId: cleaningCat?.id,
          title: 'Eco Deep Clean — Studio',
          slug: 'eco-deep-clean-studio',
          description: 'Non-toxic deep clean tuned for studios and small apartments.',
          basePrice: 140,
          priceUnit: 'visit',
          durationMinutes: 180,
          isFeatured: true,
        },
        {
          providerProfileId: profile.id,
          categoryId: photoCat?.id,
          title: 'Brand Story Session',
          slug: 'brand-story-session',
          description: 'Two-hour brand photography session with 40 retouched images.',
          basePrice: 480,
          priceUnit: 'session',
          durationMinutes: 120,
        },
      ],
    });
    console.log('[seed] provider user + services created');
  }

  const spaceCount = await prisma.space.count();
  if (spaceCount === 0) {
    for (const s of SPACES) {
      const { amenities, ...spaceData } = s;
      await prisma.space.create({
        data: {
          ...spaceData,
          isFeatured: true,
          amenities: { create: amenities },
          availability: {
            create: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
              weekday,
              startTime: '08:00',
              endTime: '23:00',
            })),
          },
        },
      });
    }
    console.log('[seed] spaces ok');
  }

  const serviceCount = await prisma.service.count({ where: { providerProfileId: null } });
  if (serviceCount === 0) {
    for (const s of SERVICES) {
      const { categorySlug, ...rest } = s;
      const cat = await prisma.serviceCategory.findUnique({ where: { slug: categorySlug } });
      await prisma.service.create({
        data: { ...rest, categoryId: cat?.id, isFeatured: true },
      });
    }
    console.log('[seed] services ok');
  }

  const settings = [
    { key: 'site.name', value: 'NeedSpire' },
    { key: 'site.tagline', value: 'EVERY NEED. ONE PLACE.' },
    { key: 'bookings.autoConfirm', value: false },
    { key: 'quotes.validityDays', value: 14 },
  ];
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
  console.log('[seed] settings ok');

  const integrations: Array<{ provider: 'STRIPE' | 'PAYPAL' | 'TWILIO' | 'SENDGRID' | 'RESEND' | 'GOOGLE_CALENDAR' | 'CUSTOM'; label: string; isActive: boolean }> = [
    { provider: 'STRIPE', label: 'Stripe Payments', isActive: true },
    { provider: 'PAYPAL', label: 'PayPal Payments', isActive: false },
    { provider: 'TWILIO', label: 'Twilio SMS', isActive: false },
    { provider: 'SENDGRID', label: 'SendGrid Email', isActive: true },
    { provider: 'RESEND', label: 'Resend Email', isActive: false },
    { provider: 'GOOGLE_CALENDAR', label: 'Google Calendar', isActive: false },
  ];
  for (const i of integrations) {
    await prisma.integration.upsert({
      where: { provider_label: { provider: i.provider, label: i.label } },
      update: {},
      create: i,
    });
  }
  console.log('[seed] integrations ok');

  const auditCount = await prisma.auditLog.count();
  if (auditCount === 0) {
    await prisma.auditLog.createMany({
      data: [
        { action: 'SEED_COMPLETED', entity: 'System', metadata: { note: 'Initial seed completed' } },
        { action: 'ROLE_CREATED', entity: 'Role', metadata: { roles: ['SUPER_ADMIN', 'ORG_ADMIN', 'STAFF', 'PROVIDER', 'CUSTOMER'] } },
      ],
    });
    console.log('[seed] audit-logs ok');
  }

  const totals = {
    users: await prisma.user.count(),
    services: await prisma.service.count(),
    spaces: await prisma.space.count(),
    categories: await prisma.serviceCategory.count(),
    roles: await prisma.role.count(),
    integrations: await prisma.integration.count(),
    auditLogs: await prisma.auditLog.count(),
  };
  console.log('[seed] done', totals);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
