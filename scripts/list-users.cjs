const { Client } = require('pg');
(async () => {
  const c = new Client({
    host: '127.0.0.1',
    port: 5433,
    user: 'postgres',
    password: 'postgres',
    database: 'postgres',
  });
  await c.connect();
  const r = await c.query('select id, email, name from "User" limit 5');
  console.log(JSON.stringify(r.rows, null, 2));
  await c.end();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
