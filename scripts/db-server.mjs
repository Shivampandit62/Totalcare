/**
 * TOTALCARE local development database.
 * Real PostgreSQL wire protocol via PGlite socket — works with Prisma,
 * psql, pg clients. Production uses real PostgreSQL (same DATABASE_URL shape).
 *
 * Usage: npm run db:start   (port from DB_PORT, default 5433)
 * Auth:  postgres / postgres  (PGlite default superuser)
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const PORT = Number(process.env.DB_PORT || 5433);
const HOST = process.env.DB_HOST || '127.0.0.1';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DB_DATA_DIR || path.join(__dirname, '..', '.data', 'pglite');
fs.mkdirSync(dataDir, { recursive: true });

const db = await PGlite.create({ dataDir });

const server = new PGLiteSocketServer({ db, port: PORT, host: HOST });
await server.start();
console.log(
  `[db] TOTALCARE dev database on postgresql://postgres:postgres@${HOST}:${PORT}/postgres`,
);

process.on('SIGINT', async () => {
  await db.close();
  process.exit(0);
});

setInterval(() => {}, 1 << 30);
