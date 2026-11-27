import { attachDatabasePool } from '@vercel/functions';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app';
import { connectToDatabase } from './db/client';
import { readEnvironment } from './environment';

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

/** The database is set up before, by `npm run db:setup`. */
async function startServer(): Promise<void> {
  const environment = readEnvironment(process.env);
  const connection = connectToDatabase(environment.DATABASE_URL);
  // On Vercel this closes idle connections before an instance is suspended. It does nothing locally.
  attachDatabasePool(connection.pool);
  const app = buildApp({ database: connection.database, logger: true });
  app.addHook('onClose', async (): Promise<void> => {
    await connection.pool.end();
  });
  closeOnShutdownSignals(app);

  await app.listen({ port: environment.PORT });
}

startServer().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
