import path from 'node:path';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseConnection {
  database: Database;
  pool: Pool;
}

export const DEFAULT_DATABASE_URL = 'postgres://energy:energy@localhost:5432/energy_readings';

const MIGRATIONS_FOLDER = path.resolve(import.meta.dirname, '../../drizzle');

export function connectToDatabase(connectionString: string): DatabaseConnection {
  const pool = new Pool({ connectionString });
  // An idle connection that breaks, for example when the database restarts, emits 'error' on
  // the pool. Without a listener that would end the process. The pool connects again by itself.
  pool.on('error', (error: Error): void => {
    console.error('Database connection failed', error);
  });
  const database = drizzle({ client: pool, schema });
  return { database, pool };
}

export async function runMigrations(database: Database): Promise<void> {
  await migrate(database, { migrationsFolder: MIGRATIONS_FOLDER });
}

export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];
