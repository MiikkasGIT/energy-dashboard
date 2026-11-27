import type { ZodTypeProvider } from '@fastify/type-provider-zod';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/client';
import { InvalidRequestParametersError } from '../plugins/error-handler';
import { createReadingsRepository } from './readings.repository';
import {
  assetsQuerySchema,
  energyByAssetSchema,
  hourlyQuerySchema,
  hourlyReadingsSchema,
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
  // The schemas of a route validate the query, type the handler and serialize the response.
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  /** Only the names of the assets that have readings are valid. */
  async function checkAssetExists(asset: AssetFilter): Promise<void> {
    if (asset === undefined) {
      return;
    }
    const assetNames = await repository.findAssetNames();
    if (!assetNames.includes(asset)) {
      throw new InvalidRequestParametersError();
    }
  }

  typedApp.get(
    '/api/readings/hourly',
    { schema: { querystring: hourlyQuerySchema, response: { 200: hourlyReadingsSchema } } },
    async (request): Promise<HourlyReadings> => {
      await checkAssetExists(request.query.asset);
      return getHourlyReadings(repository, request.query.range, request.query.asset);
    },
  );

  typedApp.get(
    '/api/readings/by-asset',
    { schema: { querystring: assetsQuerySchema, response: { 200: energyByAssetSchema } } },
    async (request): Promise<AssetEnergyShare[]> => {
      return getEnergyByAsset(repository, request.query);
    },
  );
}
