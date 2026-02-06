import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from '@shared/schema';

const { Pool } = pg;

// Build pool config: prefer individual PG* variables, fall back to DATABASE_URL
function getPoolConfig(): pg.PoolConfig {
  if (process.env.PGHOST) {
    return {
      host: process.env.PGHOST,
      port: parseInt(process.env.PGPORT || '5432'),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      ssl: { rejectUnauthorized: false },
    };
  }
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    };
  }
  throw new Error('Database configuration missing: set PGHOST (with PG* variables) or DATABASE_URL');
}

// Shared pool — also used by the session store in auth.ts
export const pool = new Pool(getPoolConfig());

// Initialize Drizzle with node-postgres adapter
export const db = drizzle(pool, { schema });

console.log('✅ Database connection initialized');
