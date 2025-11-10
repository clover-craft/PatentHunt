import { neon, neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle as drizzleHttp } from 'drizzle-orm/neon-http';
import { drizzle as drizzleWs } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import { getDatabaseUrl } from './db-url';

const databaseUrl = getDatabaseUrl();

// Configure Neon for Cloud Run compatibility
if (process.env.NODE_ENV === 'production') {
  // Production: Use HTTP fetch, no WebSockets (Cloud Run compatible)
  neonConfig.fetchConnectionCache = true;
  neonConfig.useSecureWebSocket = true;
  neonConfig.pipelineConnect = false;
} else {
  // Development: Allow WebSockets for better performance
  neonConfig.webSocketConstructor = ws;
  neonConfig.fetchConnectionCache = true;
}

// Create database client based on environment
export const db = process.env.NODE_ENV === 'production'
  ? drizzleHttp(neon(databaseUrl), { schema })
  : drizzleWs({ client: new Pool({ connectionString: databaseUrl }), schema });

// Export pool only for development (not used in production)
export const pool = process.env.NODE_ENV !== 'production' 
  ? new Pool({ connectionString: databaseUrl }) 
  : null;
