import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app';
import { connectToDatabase, runMigrations } from './db/client';
import { readEnvironment } from './environment';
import { loadReadings } from './import/load-readings';

const CSV_FILE_PATH = path.resolve(import.meta.dirname, '../../data/energy_readings.csv');
const SHUTDOWN_SIGNALS = ['SIGTERM', 'SIGINT'] as const;

/** Closing the app finishes the open requests and then runs the onClose hooks. */
function closeOnShutdownSignals(app: FastifyInstance): void {
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, (): void => {
      app.log.info({ signal }, 'Shutting down');
      void app.close();
    });
  }
}

async function startServer(): Promise<void> {
  const environment = readEnvironment(process.env);
  const connection = connectToDatabase(environment.DATABASE_URL);
  await runMigrations(connection.database);
  const insertedCount = await loadReadings(connection.database, CSV_FILE_PATH);

  const app = buildApp({ database: connection.database, logger: true });
  app.addHook('onClose', async (): Promise<void> => {
    await connection.pool.end();
  });
  closeOnShutdownSignals(app);

  app.log.info({ insertedCount }, 'CSV import finished');
  await app.listen({ port: environment.PORT });
}

startServer().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
