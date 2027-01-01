import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const connectionString =
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@127.0.0.1:5433/postgres';
    const isLocalPglite =
      connectionString.includes('127.0.0.1:5433') ||
      connectionString.includes('localhost:5433');
    const isSupabase = connectionString.includes('supabase.');
    const adapter = new PrismaPg({
      connectionString,
      // PGlite socket server multiplexes a single backend — keep pool at 1
      // so concurrent queries queue instead of opening extra connections.
      max: isLocalPglite ? 1 : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ...(isSupabase ? { ssl: { rejectUnauthorized: false } } : {}),
    });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
