import { connectToDatabase, runMigrations, type DatabaseConnection } from '../src/db/client';
import { energyReadings } from '../src/db/schema';

const TEST_DATABASE_URL = 'postgres://energy:energy@localhost:5432/energy_readings_test';

export async function connectToTestDatabase(): Promise<DatabaseConnection> {
  const connection = connectToDatabase(process.env.TEST_DATABASE_URL ?? TEST_DATABASE_URL);
  await runMigrations(connection.database);
  return connection;
}

export async function deleteAllReadings(connection: DatabaseConnection): Promise<void> {
  await connection.database.delete(energyReadings);
}
