import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@127.0.0.1:5433/postgres',
});
const prisma = new PrismaClient({ adapter });

const PROVIDER_CATEGORY_MAP: Record<string, string[]> = {
  // Active demo Beauty & Grooming specialists
  'rishi24103@gmail.com': ['beauty-personal-grooming'],
  'priya.pro@needspire.io': ['beauty-personal-grooming', 'home-cleaning', 'cleaning-hygiene'],
  // Electrical / Home Repair / Appliance specialist (NOT Beauty, NOT Movers!)
  'rahul.pro@needspire.io': ['electrical', 'home-repair-maintenance', 'appliance-repair-servicing'],
  // Plumbing / AC / Multi-Trade specialist (NOT Beauty, NOT Movers!)
  'vikram.pro@needspire.io': ['plumbing', 'home-repair-maintenance', 'appliance-repair-servicing'],
  // Packers, Movers & Relocation specialists (NOT Beauty, NOT Electrical!)
  'arjun.pro@needspire.io': ['packers-movers-relocation', 'moving-logistics'],
  'farhan.pro@needspire.io': ['packers-movers-relocation', 'moving-logistics'],
  // Event / Cleaning / Photography / Relocation specialist
  'provider@totalcare.io': ['packers-movers-relocation', 'home-cleaning', 'photography', 'event-planning'],
};

async function main() {
  const allCats = await prisma.serviceCategory.findMany({
    select: { id: true, slug: true, name: true },
  });
  const bySlug = new Map(allCats.map((c) => [c.slug, c]));

  for (const [email, slugs] of Object.entries(PROVIDER_CATEGORY_MAP)) {
    const profile = await prisma.providerProfile.findFirst({
      where: { user: { email } },
    });
    if (!profile) {
      console.log(`[skip] no profile for ${email}`);
      continue;
    }
    const ids = slugs
      .map((s) => bySlug.get(s)?.id)
      .filter((x): x is string => Boolean(x));
    await prisma.providerProfile.update({
      where: { id: profile.id },
      data: { categoryIds: ids },
    });
    const names = slugs.map((s) => bySlug.get(s)?.name || s).join(', ');
    console.log(`[updated] ${profile.displayName} (${email}) -> [${names}] (${ids.length} ids)`);
  }
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
