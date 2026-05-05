import { pool } from '../db.js';

const run = async () => {
  try {
    const res = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
    console.log('Public tables:');
    for (const row of res.rows) console.log('-', row.tablename);
  } catch (err) {
    console.error('Error querying tables:', err.message || err);
  } finally {
    await pool.end();
  }
};

run();
