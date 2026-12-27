import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@127.0.0.1:5433/postgres',
  max: 1,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const r = await prisma.$executeRaw`
    UPDATE "Ticket" SET "ticketNumber" = 'TC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
    WHERE "ticketNumber" IS NULL
  `;
  console.log('updated', r);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
