const { Client } = require('pg');
(async () => {
  const c = new Client({
    host: '127.0.0.1',
    port: 5433,
    user: process.env.DB_USER || 'totalcare',
    password: process.env.DB_PASSWORD || 'totalcare',
    database: process.env.DB_NAME || 'totalcare',
  });
  await c.connect();
  const r = await c.query(
    "select count(*)::int as n from information_schema.tables where table_schema = 'public'",
  );
  console.log('TABLES', JSON.stringify(r.rows[0]));
  await c.end();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
