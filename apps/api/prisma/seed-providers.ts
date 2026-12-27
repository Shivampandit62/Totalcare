import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

const PROVIDERS = [
  {
    email: 'rahul.pro@needspire.io',
    name: 'Rahul Mehta',
    displayName: 'Rahul Mehta',
    headline: 'Senior Home Repair & Electrical Specialist',
    bio: '9+ years handling residential electrical, appliance diagnostics, and quick home fixes across Andheri & Bandra with 100% safety compliance.',
    yearsExp: 9,
    city: 'Mumbai',
    address: 'Lokhandwala Complex, Andheri West, Mumbai',
    lat: 19.1364,
    lng: 72.8296,
    ratingAvg: 4.9,
    ratingCount: 142,
    reviews: [
      { rating: 5, comment: 'Arrived on time, diagnosed the issue in 5 minutes and fixed everything neatly. Very polite and transparent pricing.', reply: 'Thank you! Happy to help anytime.' },
      { rating: 5, comment: 'Clean work, carried all proper tools and tested everything twice before leaving.', reply: null },
      { rating: 4, comment: 'Good experience overall, quick turnaround and fair charges.', reply: 'Thanks for the feedback!' },
    ],
  },
  {
    email: 'priya.pro@needspire.io',
    name: 'Priya Sharma',
    displayName: 'Priya Sharma',
    headline: 'Certified Home Care, Cleaning & Wellness Lead',
    bio: 'Trained specialist in deep home sanitization, salon-at-home, and family care services. Known for punctual arrival and eco-safe products.',
    yearsExp: 7,
    city: 'Mumbai',
    address: 'Veera Desai Road, Andheri West, Mumbai',
    lat: 19.1242,
    lng: 72.8385,
    ratingAvg: 4.8,
    ratingCount: 98,
    reviews: [
      { rating: 5, comment: 'Super thorough and respectful! Left the place spotless and smelled fresh without harsh chemicals.', reply: 'Glad you loved the service!' },
      { rating: 5, comment: 'Very professional, followed every instruction carefully.', reply: null },
    ],
  },
  {
    email: 'vikram.pro@needspire.io',
    name: 'Vikram Patel',
    displayName: 'Vikram Patel',
    headline: 'Multi-Trade Technician & Installation Pro',
    bio: 'Experienced in AC servicing, plumbing, carpentry, and smart-home setups. Equipped with digital meters and genuine spare parts.',
    yearsExp: 11,
    city: 'Mumbai',
    address: 'Chakala, Andheri East, Mumbai',
    lat: 19.1118,
    lng: 72.8615,
    ratingAvg: 4.7,
    ratingCount: 215,
    reviews: [
      { rating: 5, comment: 'Fixed a tricky leak that two other technicians missed. Worth every rupee.', reply: 'Appreciate your trust!' },
      { rating: 4, comment: 'Very knowledgeable and explained what caused the problem.', reply: null },
    ],
  },
  {
    email: 'arjun.pro@needspire.io',
    name: 'Arjun Verma',
    displayName: 'Arjun Verma',
    headline: 'Verified NeedSpire Express Partner',
    bio: 'Fast-response specialist covering Bandra, Santacruz, and Andheri for same-day bookings, installations, and maintenance.',
    yearsExp: 5,
    city: 'Mumbai',
    address: 'Pali Hill, Bandra West, Mumbai',
    lat: 19.0607,
    lng: 72.8268,
    ratingAvg: 4.6,
    ratingCount: 64,
    reviews: [
      { rating: 5, comment: 'Quick booking confirmation and completed the job within 40 minutes.', reply: null },
      { rating: 4, comment: 'Courteous and neat work.', reply: 'Thank you!' },
    ],
  },
  {
    email: 'farhan.pro@needspire.io',
    name: 'Farhan Khan',
    displayName: 'Farhan Khan',
    headline: 'Regional Specialist — South & Central Mumbai',
    bio: 'Covers South Mumbai, Dadar, and Lower Parel (~14 km from Andheri). Available for scheduled visits and larger projects.',
    yearsExp: 8,
    city: 'Mumbai',
    address: 'Lower Parel, Mumbai',
    lat: 18.9977,
    lng: 72.8305,
    ratingAvg: 4.8,
    ratingCount: 83,
    reviews: [
      { rating: 5, comment: 'Great attention to detail and very reliable.', reply: null },
    ],
  },
];

export async function seedProvidersAndRadius(prisma: PrismaClient) {
  console.log('[providers] seeding search radius setting + verified providers + reviews…');

  await prisma.setting.upsert({
    where: { key: 'booking.searchRadiusKm' },
    update: {},
    create: {
      key: 'booking.searchRadiusKm',
      value: 10,
      group: 'booking',
    },
  });

  // Ensure existing Ava Provider also has Mumbai coordinates so they appear in nearby search
  const ava = await prisma.providerProfile.findFirst({
    where: { user: { email: 'provider@totalcare.io' } },
  });
  if (ava) {
    await prisma.providerProfile.update({
      where: { id: ava.id },
      data: {
        city: 'Mumbai',
        address: 'JB Nagar, Andheri East, Mumbai',
        lat: 19.1095,
        lng: 72.8742,
        ratingAvg: ava.ratingAvg || 4.8,
        ratingCount: ava.ratingCount || 76,
      },
    });
  }

  const providerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'PROVIDER' } });
  const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
  const passwordHash = await bcrypt.hash('Provider123!', 10);

  // Create a reviewer customer user if needed
  let reviewer = await prisma.user.findUnique({ where: { email: 'ananya.customer@needspire.io' } });
  if (!reviewer) {
    reviewer = await prisma.user.create({
      data: {
        email: 'ananya.customer@needspire.io',
        passwordHash,
        name: 'Ananya Deshmukh',
        emailVerified: new Date(),
        roles: { create: [{ roleId: customerRole.id }] },
      },
    });
  }

  // Pick a few featured services to attach sample reviews to
  const featuredServices = await prisma.service.findMany({
    where: { isActive: true },
    take: 5,
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'asc' }],
  });

  for (let idx = 0; idx < PROVIDERS.length; idx++) {
    const p = PROVIDERS[idx];
    let user = await prisma.user.findUnique({
      where: { email: p.email },
      include: { providerProfile: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: p.email,
          passwordHash,
          name: p.name,
          emailVerified: new Date(),
          roles: { create: [{ roleId: providerRole.id }] },
          providerProfile: {
            create: {
              displayName: p.displayName,
              headline: p.headline,
              bio: p.bio,
              yearsExp: p.yearsExp,
              verifiedAt: new Date(),
              city: p.city,
              address: p.address,
              lat: p.lat,
              lng: p.lng,
              ratingAvg: p.ratingAvg,
              ratingCount: p.ratingCount,
            },
          },
        },
        include: { providerProfile: true },
      });
    } else if (user.providerProfile) {
      await prisma.providerProfile.update({
        where: { id: user.providerProfile.id },
        data: {
          headline: p.headline,
          bio: p.bio,
          yearsExp: p.yearsExp,
          verifiedAt: new Date(),
          city: p.city,
          address: p.address,
          lat: p.lat,
          lng: p.lng,
          ratingAvg: p.ratingAvg,
          ratingCount: p.ratingCount,
        },
      });
    }

    // Seed reviews on a service linked or general review pool
    const targetService = featuredServices[idx % Math.max(1, featuredServices.length)];
    if (targetService) {
      const existingCount = await prisma.review.count({
        where: { serviceId: targetService.id, authorId: reviewer.id },
      });
      if (existingCount === 0) {
        for (const rev of p.reviews) {
          await prisma.review.create({
            data: {
              serviceId: targetService.id,
              authorId: reviewer.id,
              rating: rev.rating,
              comment: rev.comment,
              reply: rev.reply,
              isApproved: true,
            },
          });
        }
      }
    }
  }

  console.log('[providers] done');
}

if (require.main === module) {
  const adapter = new PrismaPg({
    connectionString:
      process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5433/postgres',
  });
  const prisma = new PrismaClient({ adapter });
  seedProvidersAndRadius(prisma)
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
