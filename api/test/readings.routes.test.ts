import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import type { DatabaseConnection } from '../src/db/client';
import { loadReadings } from '../src/import/load-readings';
import { connectToTestDatabase, deleteAllReadings } from './test-database';

const REAL_CSV = path.resolve(import.meta.dirname, '../../data/energy_readings.csv');

interface ReadingsSummaryJson {
  totalEnergyMwh: number;
  averagePricePaidEurMwh: number;
  highPriceEnergyShare: number;
  highPriceCostShare: number;
}

interface HourlyReadingsJson {
  period: { start: string; end: string };
  workdayProfile: {
    hourOfDay: number;
    averageEnergyKwh: number;
    averagePriceEurMwh: number;
    priceLevel: string;
  }[];
  summary: ReadingsSummaryJson;
  previousSummary: ReadingsSummaryJson | null;
}

interface AssetEnergyShareJson {
  asset: string;
  assetType: string;
  totalEnergyMwh: number;
  highPriceCostEur: number;
  energyShare: number;
}

describe('GET /api/readings/hourly', () => {
  let connection: DatabaseConnection;
  let app: FastifyInstance;

  async function getHourlyReadings(queryString: string): Promise<HourlyReadingsJson> {
    const response = await app.inject({ method: 'GET', url: `/api/readings/hourly${queryString}` });
    expect(response.statusCode).toBe(200);
    return response.json<HourlyReadingsJson>();
  }

  beforeAll(async () => {
    connection = await connectToTestDatabase();
    await deleteAllReadings(connection);
    await loadReadings(connection.database, REAL_CSV);
    app = buildApp({ database: connection.database, logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await deleteAllReadings(connection);
    await connection.pool.end();
  });

  it('returns period, workday profile and both summaries directly', async () => {
    const hourlyReadings = await getHourlyReadings('');

    expect(Object.keys(hourlyReadings).sort()).toEqual([
      'period',
      'previousSummary',
      'summary',
      'workdayProfile',
    ]);
  });

  it('returns the last 7 days of the data when no range is given', async () => {
    const hourlyReadings = await getHourlyReadings('');

    expect(hourlyReadings.period).toEqual({
      start: '2026-11-15T23:00:00.000Z',
      end: '2026-11-22T22:00:00.000Z',
    });
    expect(hourlyReadings.summary.totalEnergyMwh).toBeCloseTo(382.0192, 4);
    expect(hourlyReadings.summary.averagePricePaidEurMwh).toBeCloseTo(102.488, 3);
    expect(hourlyReadings.summary.highPriceEnergyShare).toBeCloseTo(0.22607, 5);
    // The HIGH hours are a larger part of the cost than of the energy.
    expect(hourlyReadings.summary.highPriceCostShare).toBeCloseTo(0.3239, 4);
  });

  it('returns the summary of the 7 days before as previousSummary', async () => {
    const hourlyReadings = await getHourlyReadings('?range=7d');

    expect(hourlyReadings.previousSummary?.totalEnergyMwh).toBeCloseTo(393.2569, 4);
    expect(hourlyReadings.previousSummary?.averagePricePaidEurMwh).toBeCloseTo(97.53, 3);
    expect(hourlyReadings.previousSummary?.highPriceEnergyShare).toBeCloseTo(0.21693, 5);
    expect(hourlyReadings.previousSummary?.highPriceCostShare).toBeCloseTo(0.31397, 5);
  });

  it('returns one entry per hour of the day averaged over Monday to Friday', async () => {
    const hourlyReadings = await getHourlyReadings('?range=7d');
    const midnight = hourlyReadings.workdayProfile[0]!;
    const evening = hourlyReadings.workdayProfile[18]!;

    expect(hourlyReadings.workdayProfile).toHaveLength(24);
    expect(midnight.hourOfDay).toBe(0);
    expect(midnight.averageEnergyKwh).toBeCloseTo(614.56, 3);
    expect(midnight.priceLevel).toBe('MEDIUM');
    expect(evening.hourOfDay).toBe(18);
    expect(evening.averageEnergyKwh).toBeCloseTo(3928.72, 3);
    expect(evening.averagePriceEurMwh).toBeCloseTo(166.074, 3);
    expect(evening.priceLevel).toBe('HIGH');
  });

  it('returns the last 28 days with the workday profile of four weeks for range=28d', async () => {
    const hourlyReadings = await getHourlyReadings('?range=28d');
    // 8:00 is a HIGH price hour on most of the 20 workdays, in the last week alone it is not.
    const morning = hourlyReadings.workdayProfile[8]!;

    expect(hourlyReadings.period.start).toBe('2026-10-25T23:00:00.000Z');
    expect(hourlyReadings.summary.totalEnergyMwh).toBeCloseTo(1544.1919, 4);
    expect(hourlyReadings.previousSummary?.totalEnergyMwh).toBeCloseTo(1519.0483, 4);
    expect(hourlyReadings.workdayProfile).toHaveLength(24);
    expect(morning.averageEnergyKwh).toBeCloseTo(3855.98, 3);
    expect(morning.averagePriceEurMwh).toBeCloseTo(133.499, 3);
    expect(morning.priceLevel).toBe('HIGH');
  });

  it('returns all the data and no previousSummary for range=all', async () => {
    const hourlyReadings = await getHourlyReadings('?range=all');

    expect(hourlyReadings.period).toEqual({
      start: '2026-09-27T22:00:00.000Z',
      end: '2026-11-22T22:00:00.000Z',
    });
    expect(hourlyReadings.summary.totalEnergyMwh).toBeCloseTo(3063.8912, 4);
    expect(hourlyReadings.workdayProfile).toHaveLength(24);
    expect(hourlyReadings.previousSummary).toBeNull();
  });

  it('returns the profile and both summaries of the given asset only', async () => {
    const hourlyReadings = await getHourlyReadings('?asset=Induction%20furnace%201');
    const allAssets = await getHourlyReadings('');

    expect(hourlyReadings.period).toEqual(allAssets.period);
    expect(hourlyReadings.summary.totalEnergyMwh).toBeCloseTo(131.8117, 4);
    // The furnace runs from 6:00 to 21:00, the other hours of the day have no readings.
    expect(hourlyReadings.workdayProfile).toHaveLength(16);
    expect(hourlyReadings.workdayProfile[0]!.hourOfDay).toBe(6);
    expect(hourlyReadings.workdayProfile[0]!.averageEnergyKwh).toBeCloseTo(1444.22, 2);
    expect(hourlyReadings.previousSummary?.totalEnergyMwh).toBeLessThan(
      allAssets.previousSummary!.totalEnergyMwh,
    );
  });

  it.each(['?range=24h', '?asset=Unknown'])(
    'answers %s with a neutral 400',
    async (queryString) => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/readings/hourly${queryString}`,
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ message: 'Invalid request parameters' });
    },
  );
});

describe('GET /api/readings/by-asset', () => {
  let connection: DatabaseConnection;
  let app: FastifyInstance;
  let assets: AssetEnergyShareJson[];

  async function getAssets(queryString: string): Promise<AssetEnergyShareJson[]> {
    const response = await app.inject({
      method: 'GET',
      url: `/api/readings/by-asset${queryString}`,
    });
    expect(response.statusCode).toBe(200);
    return response.json<AssetEnergyShareJson[]>();
  }

  beforeAll(async () => {
    connection = await connectToTestDatabase();
    await deleteAllReadings(connection);
    await loadReadings(connection.database, REAL_CSV);
    app = buildApp({ database: connection.database, logger: false });
    await app.ready();

    assets = await getAssets('');
  });

  afterAll(async () => {
    await app.close();
    await deleteAllReadings(connection);
    await connection.pool.end();
  });

  it('returns one entry per asset for the last 7 days, the largest consumer first', () => {
    expect(assets).toHaveLength(8);
    for (let index = 1; index < assets.length; index += 1) {
      expect(assets[index - 1]!.totalEnergyMwh).toBeGreaterThanOrEqual(
        assets[index]!.totalEnergyMwh,
      );
    }
  });

  it('returns the total energy and the share of every asset', () => {
    let totalEnergyMwh = 0;
    let totalShare = 0;
    for (const asset of assets) {
      totalEnergyMwh += asset.totalEnergyMwh;
      totalShare += asset.energyShare;
    }

    expect(totalEnergyMwh).toBeCloseTo(382.0192, 4);
    expect(totalShare).toBeCloseTo(1, 10);
    expect(Object.keys(assets[0]!).sort()).toEqual([
      'asset',
      'assetType',
      'energyShare',
      'highPriceCostEur',
      'totalEnergyMwh',
    ]);
  });

  it('returns for every asset what its energy in HIGH price hours cost', async () => {
    let highPriceCostEur = 0;
    for (const asset of assets) {
      highPriceCostEur += asset.highPriceCostEur;
    }

    const response = await app.inject({ method: 'GET', url: '/api/readings/hourly' });
    const summary = response.json<HourlyReadingsJson>().summary;
    const totalCostEur = summary.totalEnergyMwh * summary.averagePricePaidEurMwh;

    // Over all assets this is the same share of the cost the hourly summary reports.
    expect(highPriceCostEur / totalCostEur).toBeCloseTo(summary.highPriceCostShare, 10);
  });

  it.each([
    ['7d', 382.0192],
    ['28d', 1544.1919],
    ['all', 3063.8912],
  ])('adds up only the energy of the range %s', async (range, expectedTotalEnergyMwh) => {
    const assetsOfRange = await getAssets(`?range=${range}`);

    let totalEnergyMwh = 0;
    for (const asset of assetsOfRange) {
      totalEnergyMwh += asset.totalEnergyMwh;
    }
    expect(totalEnergyMwh).toBeCloseTo(expectedTotalEnergyMwh, 4);
  });

  it('ignores a given asset and still returns all assets', async () => {
    const assetsOfFilter = await getAssets('?asset=Induction%20furnace%201');

    expect(assetsOfFilter).toEqual(assets);
  });

  it.each([
    ['?sortBy=totalEnergyMwh', 'totalEnergyMwh'],
    ['?sortBy=highPriceCostEur', 'highPriceCostEur'],
  ] as const)('sorts %s descending when no direction is given', async (queryString, field) => {
    const sortedAssets = await getAssets(queryString);

    expect(sortedAssets).toHaveLength(8);
    for (let index = 1; index < sortedAssets.length; index += 1) {
      expect(sortedAssets[index - 1]![field]).toBeGreaterThanOrEqual(sortedAssets[index]![field]);
    }
  });

  it.each(['totalEnergyMwh', 'highPriceCostEur'] as const)(
    'sorts by %s in both directions',
    async (sortBy) => {
      const ascendingAssets = await getAssets(`?sortBy=${sortBy}&direction=asc`);
      const descendingAssets = await getAssets(`?sortBy=${sortBy}&direction=desc`);

      for (let index = 1; index < ascendingAssets.length; index += 1) {
        expect(ascendingAssets[index - 1]![sortBy]).toBeLessThanOrEqual(
          ascendingAssets[index]![sortBy],
        );
      }
      // The shares are added up in the order of the rows, so their last digit depends on it.
      // The order itself is what both directions have to agree on.
      const ascendingNames: string[] = [];
      for (const asset of ascendingAssets) {
        ascendingNames.push(asset.asset);
      }
      const descendingNames: string[] = [];
      for (const asset of descendingAssets) {
        descendingNames.push(asset.asset);
      }
      expect(descendingNames).toEqual(ascendingNames.toReversed());
    },
  );

  it('sorts by asset name in both directions', async () => {
    const ascendingAssets = await getAssets('?sortBy=asset&direction=asc');
    const descendingAssets = await getAssets('?sortBy=asset&direction=desc');

    const ascendingNames: string[] = [];
    for (const asset of ascendingAssets) {
      ascendingNames.push(asset.asset);
    }
    expect(ascendingNames).toEqual([
      'Chiller with cold storage',
      'CNC machining line',
      'Compressed air station',
      'Forklift charging',
      'Hall ventilation and HVAC',
      'Induction furnace 1',
      'Paint shop dryer',
      'Wastewater treatment',
    ]);
    expect(descendingAssets).toEqual(ascendingAssets.toReversed());
  });

  it.each([
    '?range=24h',
    '?sortBy=energyShare',
    '?sortBy=assetType',
    '?sortBy=',
    '?sortBy=asset;drop table energy_readings',
    '?direction=up',
    '?direction=',
  ])('answers %s with a neutral 400', async (queryString) => {
    const response = await app.inject({
      method: 'GET',
      url: `/api/readings/by-asset${queryString}`,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message: 'Invalid request parameters' });
  });
});
