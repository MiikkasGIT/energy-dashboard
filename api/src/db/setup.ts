import path from 'node:path';
import { readEnvironment } from '../environment';
import { loadReadings } from '../import/load-readings';
import { connectToDatabase, runMigrations } from './client';

const CSV_FILE_PATH = path.resolve(import.meta.dirname, '../../../data/energy_readings.csv');

/** Runs the migrations and imports the CSV. Running it again inserts nothing new. */
async function setUpDatabase(): Promise<void> {
  const environment = readEnvironment(process.env);
  const connection = connectToDatabase(environment.DATABASE_URL);
  await runMigrations(connection.database);
  const insertedCount = await loadReadings(connection.database, CSV_FILE_PATH);
  console.log(`CSV import finished, ${insertedCount} readings inserted`);
  await connection.pool.end();
}

setUpDatabase().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
