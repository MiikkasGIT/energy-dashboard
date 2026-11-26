import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/client';
import { createReadingsRepository } from './readings.repository';
import {
  createAssetQuerySchema,
  rangeQuerySchema,
  readingsQuerySchema,
  type AssetEnergyShare,
  type AssetFilter,
  type HourlyReadings,
  type ReadingsPage,
} from './readings.schemas';
import { getEnergyByAsset, getHourlyReadings, getReadingsPage } from './readings.service';

export interface ReadingsRoutesOptions {
  database: Database;
}

export async function readingsRoutes(
  app: FastifyInstance,
  options: ReadingsRoutesOptions,
): Promise<void> {
  const repository = createReadingsRepository(options.database);

  async function parseAsset(requestQuery: unknown): Promise<AssetFilter> {
    const assetNames = await repository.findAssetNames();
    return createAssetQuerySchema(assetNames).parse(requestQuery).asset;
  }

  app.get('/api/readings', async (request): Promise<ReadingsPage> => {
    // An invalid query throws a ZodError, the central error handler turns it into a 400.
    const query = readingsQuerySchema.parse(request.query);
    const asset = await parseAsset(request.query);
    return getReadingsPage(repository, query, asset);
  });

  app.get('/api/readings/hourly', async (request): Promise<HourlyReadings> => {
    const query = rangeQuerySchema.parse(request.query);
    const asset = await parseAsset(request.query);
    return getHourlyReadings(repository, query.range, asset);
  });

  app.get('/api/readings/by-asset', async (request): Promise<AssetEnergyShare[]> => {
    const query = rangeQuerySchema.parse(request.query);
    const asset = await parseAsset(request.query);
    return getEnergyByAsset(repository, query.range, asset);
  });
}
