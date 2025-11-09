import { readFileSync, existsSync } from 'fs';

export function getDatabaseUrl(): string {
  const replitDbPath = '/tmp/replitdb';
  
  if (existsSync(replitDbPath)) {
    try {
      const dbUrl = readFileSync(replitDbPath, 'utf-8').trim();
      if (dbUrl) {
        console.log('[db-url] Using DATABASE_URL from /tmp/replitdb (production)');
        return dbUrl;
      }
    } catch (error) {
      console.error('[db-url] Error reading /tmp/replitdb:', error);
    }
  }
  
  if (process.env.DATABASE_URL) {
    console.log('[db-url] Using DATABASE_URL from environment variable (development)');
    return process.env.DATABASE_URL;
  }
  
  throw new Error(
    "DATABASE_URL not found. Expected either /tmp/replitdb file (production) or DATABASE_URL environment variable (development)"
  );
}
