import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import { getDatabaseUrl } from './db-url';

// Configure WebSocket for Neon only in development (Node.js environment)
// In production deployments, fetch API is used instead
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
  neonConfig.webSocketConstructor = ws;
} else {
  // Production: Use fetch-based connection pooling
  neonConfig.fetchConnectionCache = true;
}

const databaseUrl = getDatabaseUrl();

export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle({ client: pool, schema });
