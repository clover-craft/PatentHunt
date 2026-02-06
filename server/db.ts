import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from '@shared/schema';

// Support both DATABASE_URL and individual PG* variables
function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  // Build a connection string from individual PG* variables
  const { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE } = process.env;
  if (PGHOST && PGUSER && PGPASSWORD && PGDATABASE) {
    return `postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT || '5432'}/${PGDATABASE}?sslmode=require`;
  }
  throw new Error('Database configuration missing: set DATABASE_URL or PGHOST/PGUSER/PGPASSWORD/PGDATABASE');
}

export const databaseUrl = getDatabaseUrl();

// Create HTTP-only Neon connection (Cloud Run compatible — no TCP sockets needed)
const sql = neon(databaseUrl, {
  fetchOptions: {
    cache: 'no-store'
  }
});

// Initialize Drizzle with HTTP adapter
export const db = drizzle(sql, { schema });

console.log('✅ Database connection initialized (HTTP mode)');
