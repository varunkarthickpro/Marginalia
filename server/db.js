/** Shared PostgreSQL pool. Configure with DATABASE_URL. */
import pg from 'pg';

// NUMERIC (progress_pct) comes back as a string by default — parse it to a JS number.
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

export const DEFAULT_DATABASE_URL = 'postgres://postgres:postgres@localhost:5432/marginalia';

export function createPool(connectionString = process.env.DATABASE_URL || DEFAULT_DATABASE_URL) {
  return new pg.Pool({ connectionString, max: 10 });
}
