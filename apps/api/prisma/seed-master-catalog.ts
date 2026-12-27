import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { MASTER_CATALOG, slugify } from './master-catalog';
import { getServicePriceSpec } from './service-pricing';

const FEATURED_SERVICES = new Set([
  'switch-replacement',
  'ac-servicing',
  'full-home-cleaning',
  'sofa-cleaning',
  'cockroach-treatment',
  'wall-painting',
  'haircut',
  'personal-training',
  'wedding-planning',
  'wedding-photography',
  'website-development',
  'car-servicing',
]);

export async function seedMasterCatalog(prisma: PrismaClient) {
  console.log('[master-catalog] syncing 45 categories, 135 subcategories, 540 services…');

  const providerUser = await prisma.user.findUnique({
    where: { email: 'provider@totalcare.io' },
    include: { providerProfile: true },
  });
  let providerProfileId = providerUser?.providerProfile?.id ?? null;

  if (!providerProfileId && providerUser) {
    const profile = await prisma.providerProfile.create({
      data: {
        userId: providerUser.id,
        displayName: providerUser.name,
        headline: 'Verified NeedSpire Partner',
        verifiedAt: new Date(),
      },
    });
    providerProfileId = profile.id;
  }

  const keepSlugs = new Set<string>();
  let mainCount = 0;
  let subCount = 0;
  let serviceCount = 0;

  for (let i = 0; i < MASTER_CATALOG.length; i++) {
    const cat = MASTER_CATALOG[i];
    keepSlugs.add(cat.slug);

    const mainRecord = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: `Booking: ${cat.bookingModel}`,
        parentId: null,
        sortOrder: i + 1,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: `Booking: ${cat.bookingModel}`,
        parentId: null,
        sortOrder: i + 1,
        isActive: true,
      },
    });
    mainCount++;

    for (let j = 0; j < cat.subcategories.length; j++) {
      const sub = cat.subcategories[j];
      keepSlugs.add(sub.slug);

      const subRecord = await prisma.serviceCategory.upsert({
        where: { slug: sub.slug },
        update: {
          name: sub.name,
          description: `${cat.name} · ${cat.bookingModel}`,
          parentId: mainRecord.id,
          sortOrder: (i + 1) * 10 + (j + 1),
        },
        create: {
          name: sub.name,
          slug: sub.slug,
          description: `${cat.name} · ${cat.bookingModel}`,
          parentId: mainRecord.id,
          sortOrder: (i + 1) * 10 + (j + 1),
          isActive: true,
        },
      });
      subCount++;

      for (let k = 0; k < sub.services.length; k++) {
        const title = sub.services[k];
        const serviceSlug = slugify(title);
        const spec = getServicePriceSpec(serviceSlug);

        await prisma.service.upsert({
          where: { slug: serviceSlug },
          update: {
            title,
            categoryId: subRecord.id,
            ...(providerProfileId ? { providerProfileId } : {}),
            description: `${title} under ${sub.name} (${cat.name}). Booking model: ${cat.bookingModel}.`,
            basePrice: spec.price,
            priceUnit: spec.unit,
            durationMinutes: spec.duration,
            isFeatured: FEATURED_SERVICES.has(serviceSlug),
          },
          create: {
            title,
            slug: serviceSlug,
            categoryId: subRecord.id,
            ...(providerProfileId ? { providerProfileId } : {}),
            description: `${title} under ${sub.name} (${cat.name}). Booking model: ${cat.bookingModel}.`,
            basePrice: spec.price,
            priceUnit: spec.unit,
            durationMinutes: spec.duration,
            isActive: true,
            isFeatured: FEATURED_SERVICES.has(serviceSlug),
          },
        });
        serviceCount++;
      }
    }
  }

  // Hide legacy categories that are not part of the 45+135 master catalog
  await prisma.serviceCategory.updateMany({
    where: { slug: { notIn: Array.from(keepSlugs) } },
    data: { isActive: false },
  });

  console.log(
    `[master-catalog] done: ${mainCount} main categories, ${subCount} subcategories, ${serviceCount} services`,
  );
}

if (require.main === module) {
  const adapter = new PrismaPg({
    connectionString:
      process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5433/postgres',
  });
  const prisma = new PrismaClient({ adapter });
  seedMasterCatalog(prisma)
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
