import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from '@shared/schema';

const { Pool } = pg;

// Get DATABASE_URL directly from environment
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: databaseUrl,
});

// Initialize Drizzle with node-postgres adapter
export const db = drizzle(pool, { schema });

console.log('✅ Database connection initialized');
