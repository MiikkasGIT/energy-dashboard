import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import type { DatabaseConnection } from '../src/db/client';
import { loadReadings } from '../src/import/load-readings';
import { connectToTestDatabase, deleteAllReadings } from './test-database';

const REAL_CSV = path.resolve(import.meta.dirname, '../../data/energy_readings.csv');

interface ReadingJson {
  id: string;
  externalId: string;
  asset: string;
  assetType: string;
  measuredAt: string;
  energyKwh: number;
  priceEurMwh: number;
  priceLevel: string;
}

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
  totalEnergyKwh: number;
  highPriceCostEur: number;
  energyShare: number;
}

interface ReadingsPageJson {
  content: ReadingJson[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

describe('GET /api/readings', () => {
  let connection: DatabaseConnection;
  let app: FastifyInstance;

  async function getPage(queryString: string): Promise<ReadingsPageJson> {
    const response = await app.inject({ method: 'GET', url: `/api/readings${queryString}` });
    expect(response.statusCode).toBe(200);
    return response.json<ReadingsPageJson>();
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

  it('returns the first page of the last 7 days sorted by time when no parameters are given', async () => {
    const page = await getPage('');

    expect(Object.keys(page).sort()).toEqual([
      'content',
      'page',
      'size',
      'totalElements',
      'totalPages',
    ]);
    expect(page.page).toBe(0);
    expect(page.size).toBe(10);
    expect(page.totalElements).toBe(1104);
    expect(page.totalPages).toBe(111);
    expect(page.content).toHaveLength(10);
    expect(page.content[0]?.measuredAt).toBe('2026-11-15T23:00:00.000Z');
  });

  it.each([
    ['7d', 1104, '2026-11-15T23:00:00.000Z'],
    ['28d', 4416, '2026-10-25T23:00:00.000Z'],
    ['all', 8837, '2026-09-27T22:00:00.000Z'],
  ])('returns only the readings of the range %s', async (range, totalElements, firstTime) => {
    const page = await getPage(`?range=${range}`);
    const lastPage = await getPage(`?range=${range}&direction=desc`);

    expect(page.totalElements).toBe(totalElements);
    expect(page.content[0]?.measuredAt).toBe(firstTime);
    expect(lastPage.content[0]?.measuredAt).toBe('2026-11-22T22:00:00.000Z');
  });

  it('returns only the readings of the given asset', async () => {
    const page = await getPage('?asset=Induction%20furnace%201&size=100');

    // The furnace only runs during the day.
    expect(page.totalElements).toBe(88);
    expect(page.totalPages).toBe(1);
    expect(page.content).toHaveLength(88);
    for (const reading of page.content) {
      expect(reading.asset).toBe('Induction furnace 1');
    }
  });

  it('returns real JSON types for one reading', async () => {
    const page = await getPage('?size=1');
    const reading = page.content[0];

    expect(typeof reading?.energyKwh).toBe('number');
    expect(typeof reading?.priceEurMwh).toBe('number');
    expect(reading?.externalId).toMatch(/^R\d+$/);
    expect(reading?.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('returns the requested page and size', async () => {
    const page = await getPage('?page=3&size=25');

    expect(page.page).toBe(3);
    expect(page.size).toBe(25);
    expect(page.totalPages).toBe(45);
    expect(page.content).toHaveLength(25);
  });

  it('returns the remaining rows on the last page and nothing after it', async () => {
    const lastPage = await getPage('?page=11&size=100');
    const pageAfterLast = await getPage('?page=12&size=100');

    expect(lastPage.content).toHaveLength(4);
    expect(pageAfterLast.content).toHaveLength(0);
  });

  it('does not repeat or skip rows between pages when many rows share the sort value', async () => {
    const seenIds = new Set<string>();
    for (let pageNumber = 0; pageNumber < 12; pageNumber += 1) {
      const page = await getPage(`?sortBy=priceLevel&size=100&page=${pageNumber}`);
      for (const reading of page.content) {
        seenIds.add(reading.id);
      }
    }

    expect(seenIds.size).toBe(1104);
  });

  it.each([
    ['asset', 'asc', 'Chiller with cold storage'],
    ['asset', 'desc', 'Wastewater treatment'],
    ['assetType', 'asc', 'charging'],
    ['assetType', 'desc', 'utility'],
    ['priceLevel', 'asc', 'LOW'],
    ['priceLevel', 'desc', 'HIGH'],
  ] as const)('sorts by %s %s', async (sortBy, direction, expectedFirstValue) => {
    const page = await getPage(`?sortBy=${sortBy}&direction=${direction}`);

    expect(page.content[0]?.[sortBy]).toBe(expectedFirstValue);
  });

  it.each(['energyKwh', 'priceEurMwh', 'measuredAt'] as const)(
    'sorts by %s in both directions',
    async (sortBy) => {
      const ascendingPage = await getPage(`?sortBy=${sortBy}&direction=asc&size=100`);
      const descendingPage = await getPage(`?sortBy=${sortBy}&direction=desc&size=100`);

      for (let index = 1; index < ascendingPage.content.length; index += 1) {
        const previous = ascendingPage.content[index - 1]![sortBy];
        const current = ascendingPage.content[index]![sortBy];
        expect(previous <= current).toBe(true);
      }
      for (let index = 1; index < descendingPage.content.length; index += 1) {
        const previous = descendingPage.content[index - 1]![sortBy];
        const current = descendingPage.content[index]![sortBy];
        expect(previous >= current).toBe(true);
      }
      expect(ascendingPage.content[0]![sortBy]).not.toBe(descendingPage.content[0]![sortBy]);
    },
  );

  it.each([
    '?page=-1',
    '?page=abc',
    '?page=1.5',
    '?size=0',
    '?size=101',
    '?sortBy=id',
    '?sortBy=externalId',
    '?sortBy=measured_at;drop table energy_readings',
    '?direction=up',
    '?range=24h',
    '?range=',
    '?asset=Unknown',
    '?asset=',
  ])('answers %s with a neutral 400', async (queryString) => {
    const response = await app.inject({ method: 'GET', url: `/api/readings${queryString}` });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message: 'Invalid request parameters' });
  });
});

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
      expect(assets[index - 1]!.totalEnergyKwh).toBeGreaterThanOrEqual(
        assets[index]!.totalEnergyKwh,
      );
    }
  });

  it('returns the total energy and the share of every asset', () => {
    let totalEnergyKwh = 0;
    let totalShare = 0;
    for (const asset of assets) {
      totalEnergyKwh += asset.totalEnergyKwh;
      totalShare += asset.energyShare;
    }

    expect(totalEnergyKwh).toBeCloseTo(382019.2, 1);
    expect(totalShare).toBeCloseTo(1, 10);
    expect(Object.keys(assets[0]!).sort()).toEqual([
      'asset',
      'assetType',
      'energyShare',
      'highPriceCostEur',
      'totalEnergyKwh',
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
    ['7d', 382019.2],
    ['28d', 1544191.9],
    ['all', 3063891.2],
  ])('adds up only the energy of the range %s', async (range, expectedTotalEnergyKwh) => {
    const assetsOfRange = await getAssets(`?range=${range}`);

    let totalEnergyKwh = 0;
    for (const asset of assetsOfRange) {
      totalEnergyKwh += asset.totalEnergyKwh;
    }
    expect(totalEnergyKwh).toBeCloseTo(expectedTotalEnergyKwh, 1);
  });

  it('returns only the given asset, which then is all of the energy', async () => {
    const assetsOfFilter = await getAssets('?asset=Induction%20furnace%201');

    expect(assetsOfFilter).toHaveLength(1);
    expect(assetsOfFilter[0]!.asset).toBe('Induction furnace 1');
    expect(assetsOfFilter[0]!.totalEnergyKwh).toBeCloseTo(131811.7, 1);
    expect(assetsOfFilter[0]!.energyShare).toBe(1);
  });

  it.each(['?range=24h', '?asset=Unknown'])(
    'answers %s with a neutral 400',
    async (queryString) => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/readings/by-asset${queryString}`,
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ message: 'Invalid request parameters' });
    },
  );
});
