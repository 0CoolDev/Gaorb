import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

// Use an in-memory SQLite database for development
const dbUrl = process.env.DATABASE_URL || 'sqlite::memory:';

export const pool = new Pool({ connectionString: dbUrl });
export const db = drizzle({ client: pool, schema });