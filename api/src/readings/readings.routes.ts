import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/client';
import { createReadingsRepository } from './readings.repository';
import { readingsQuerySchema, type HourlyReadings, type ReadingsPage } from './readings.schemas';
import { getHourlyReadings, getReadingsPage } from './readings.service';

export interface ReadingsRoutesOptions {
  database: Database;
}

export async function readingsRoutes(
  app: FastifyInstance,
  options: ReadingsRoutesOptions,
): Promise<void> {
  const repository = createReadingsRepository(options.database);

  app.get('/api/readings', async (request): Promise<ReadingsPage> => {
    // An invalid query throws a ZodError, the central error handler turns it into a 400.
    const query = readingsQuerySchema.parse(request.query);
    return getReadingsPage(repository, query);
  });

  app.get('/api/readings/hourly', async (): Promise<HourlyReadings> => {
    return getHourlyReadings(repository);
  });
}
