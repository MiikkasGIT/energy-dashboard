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

interface HourlyReadingsJson {
  hours: {
    hour: string;
    totalEnergyKwh: number;
    priceEurMwh: number;
    priceLevel: string;
  }[];
  summary: {
    totalEnergyMwh: number;
    averagePricePaidEurMwh: number;
    highPriceEnergyShare: number;
  };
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

  it('returns the first page sorted by time when no parameters are given', async () => {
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
  ])('answers %s with a neutral 400', async (queryString) => {
    const response = await app.inject({ method: 'GET', url: `/api/readings${queryString}` });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message: 'Invalid request parameters' });
  });
});

describe('GET /api/readings/hourly', () => {
  let connection: DatabaseConnection;
  let app: FastifyInstance;
  let hourlyReadings: HourlyReadingsJson;

  beforeAll(async () => {
    connection = await connectToTestDatabase();
    await deleteAllReadings(connection);
    await loadReadings(connection.database, REAL_CSV);
    app = buildApp({ database: connection.database, logger: false });
    await app.ready();

    const response = await app.inject({ method: 'GET', url: '/api/readings/hourly' });
    expect(response.statusCode).toBe(200);
    hourlyReadings = response.json<HourlyReadingsJson>();
  });

  afterAll(async () => {
    await app.close();
    await deleteAllReadings(connection);
    await connection.pool.end();
  });

  it('returns hours and summary directly', () => {
    expect(Object.keys(hourlyReadings).sort()).toEqual(['hours', 'summary']);
  });

  it('returns one entry per hour of the week, oldest first', () => {
    expect(hourlyReadings.hours).toHaveLength(168);
    expect(hourlyReadings.hours[0]).toEqual({
      hour: '2026-11-15T23:00:00.000Z',
      totalEnergyKwh: 626.9,
      priceEurMwh: 87.54,
      priceLevel: 'MEDIUM',
    });
    expect(hourlyReadings.hours[1]?.hour).toBe('2026-11-16T00:00:00.000Z');
    expect(hourlyReadings.hours[167]?.hour).toBe('2026-11-22T22:00:00.000Z');
  });

  it('returns the summary of the whole dataset', () => {
    expect(hourlyReadings.summary.totalEnergyMwh).toBeCloseTo(382.0192, 4);
    expect(hourlyReadings.summary.averagePricePaidEurMwh).toBeCloseTo(102.488, 3);
    expect(hourlyReadings.summary.highPriceEnergyShare).toBeCloseTo(0.22607, 5);
  });
});
