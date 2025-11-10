import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from '@shared/schema';

// Get DATABASE_URL directly from environment
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Create HTTP-only Neon connection (Cloud Run compatible)
const sql = neon(databaseUrl, {
  fetchOptions: {
    cache: 'no-store'
  }
});

// Initialize Drizzle with HTTP adapter
export const db = drizzle(sql, { schema });

console.log('✅ Database connection initialized (HTTP mode)');
