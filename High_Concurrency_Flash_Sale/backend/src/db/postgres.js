import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { seedDemo } from './database.js';

const schema = new URL('./schema.postgres.sql', import.meta.url);
const businessSchema = new URL('./schema.business.sql', import.meta.url);

function statement(query, sql) {
  let index = 0;
  // The shared modules use SQLite's placeholder and ordering syntax.
  const text = sql.replace(/\?/g, () => `$${++index}`)
    .replace(/\browid\b/g, 'arrival_order')
    .replace('datetime(e.starts_at)', 'CAST(e.starts_at AS timestamptz)');
  const rows = async values => (await query(text, values)).rows.map(row => {
    delete row.arrival_order;
    return row;
  });
  return {
    all: (...values) => rows(values),
    get: async (...values) => (await rows(values))[0],
    run: async (...values) => ({ changes: (await query(text, values)).rowCount }),
  };
}

export async function openPostgres(connectionString, { seed = false } = {}) {
  const url = new URL(connectionString);
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('DATABASE_URL phải là địa chỉ PostgreSQL.');
  }
  url.searchParams.set('sslmode', 'verify-full');
  if (!url.searchParams.has('sslrootcert') && /\.supabase\.(com|co)$/.test(url.hostname)) {
    url.searchParams.set('sslrootcert', fileURLToPath(new URL('./supabase-ca.crt', import.meta.url)));
  }
  const pool = new pg.Pool({
    connectionString: url.toString(),
    connectionTimeoutMillis: 8000,
    max: 5,
    types: { getTypeParser: (oid, format) => oid === 20 ? Number : pg.types.getTypeParser(oid, format) },
  });
  pool.on('error', error => console.error('Kết nối PostgreSQL bị gián đoạn:', error.code ?? error.name));

  async function withClient(work) {
    const client = await pool.connect();
    try {
      await client.query('SET search_path TO flashstage');
      return await work(client.query.bind(client));
    } finally {
      client.release();
    }
  }

  function transaction(work) {
    return withClient(async query => {
      await query('BEGIN');
      try {
        // Match SQLite's single-writer semantics for stock, quotas and payments.
        await query('SELECT pg_catalog.pg_advisory_xact_lock(1718378867, 1)');
        const result = await work({ exec: query, prepare: sql => statement(query, sql) });
        await query('COMMIT');
        return result;
      } catch (error) {
        await query('ROLLBACK');
        throw error;
      }
    });
  }

  try {
    const ddl = await readFile(schema, 'utf8');
    await transaction(async db => {
      await db.exec('CREATE SCHEMA IF NOT EXISTS flashstage');
      await db.exec(ddl);
      await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      const migration = '001_business_schema';
      const applied = await db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(migration);
      if (!applied) {
        await db.exec(await readFile(businessSchema, 'utf8'));
        await db.prepare('INSERT INTO schema_migrations(name) VALUES (?)').run(migration);
      }
      const invitationMigration = '002_account_invitations';
      if (!(await db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(invitationMigration))) {
        const invitationDdl = await readFile(new URL('./schema.invitations.sql', import.meta.url), 'utf8');
        await db.exec(invitationDdl.replace('organization_id TEXT NOT NULL', 'organization_id UUID NOT NULL'));
        await db.prepare('INSERT INTO schema_migrations(name) VALUES (?)').run(invitationMigration);
      }
      if (seed) await seedDemo(db);
    });
  } catch (error) {
    await pool.end();
    throw error;
  }

  return {
    prepare: sql => statement((text, values) => withClient(query => query(text, values)), sql),
    transaction,
    close: () => pool.end(),
  };
}
