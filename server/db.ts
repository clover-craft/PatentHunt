import { neon, neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import { getDatabaseUrl } from './db-url';

// Configure Neon for Cloud Run compatibility
if (process.env.NODE_ENV === 'production') {
  // Production: Use HTTP fetch, no WebSockets (Cloud Run compatible)
  neonConfig.fetchConnectionCache = true;
  neonConfig.useSecureWebSocket = true;
  neonConfig.pipelineConnect = false;
} else {
  // Development: Allow WebSockets
  neonConfig.webSocketConstructor = ws;
  neonConfig.fetchConnectionCache = true;
}

const databaseUrl = getDatabaseUrl();

// Use HTTP-based connection pool for Cloud Run
export const pool = new Pool({ 
  connectionString: databaseUrl,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined
});

// Export neon SQL client for HTTP-based queries
export const sql = neon(databaseUrl);

export const db = drizzle({ client: pool, schema });
