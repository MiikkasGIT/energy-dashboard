import path from 'node:path';
import { buildApp } from './app';
import { connectToDatabase, DEFAULT_DATABASE_URL, runMigrations } from './db/client';
import { loadReadings } from './import/load-readings';

const DEFAULT_PORT = 3000;
const CSV_FILE_PATH = path.resolve(import.meta.dirname, '../../data/energy_readings.csv');

function readDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl === undefined) {
    return DEFAULT_DATABASE_URL;
  }
  return databaseUrl;
}

function readPort(): number {
  const port = process.env.PORT;
  if (port === undefined) {
    return DEFAULT_PORT;
  }
  return Number(port);
}

async function startServer(): Promise<void> {
  const connection = connectToDatabase(readDatabaseUrl());
  await runMigrations(connection.database);
  const insertedCount = await loadReadings(connection.database, CSV_FILE_PATH);

  const app = buildApp({ database: connection.database, logger: true });
  app.log.info({ insertedCount }, 'CSV import finished');
  await app.listen({ port: readPort() });
}

startServer().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
