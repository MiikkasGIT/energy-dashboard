import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/client';
import { createReadingsRepository } from './readings.repository';
import {
  assetsQuerySchema,
  createAssetQuerySchema,
  rangeQuerySchema,
  type AssetEnergyShare,
  type AssetFilter,
  type HourlyReadings,
} from './readings.schemas';
import { getEnergyByAsset, getHourlyReadings } from './readings.service';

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

  app.get('/api/readings/hourly', async (request): Promise<HourlyReadings> => {
    // An invalid query throws a ZodError, the central error handler turns it into a 400.
    const query = rangeQuerySchema.parse(request.query);
    const asset = await parseAsset(request.query);
    return getHourlyReadings(repository, query.range, asset);
  });

  app.get('/api/readings/by-asset', async (request): Promise<AssetEnergyShare[]> => {
    const query = assetsQuerySchema.parse(request.query);
    return getEnergyByAsset(repository, query);
  });
}
