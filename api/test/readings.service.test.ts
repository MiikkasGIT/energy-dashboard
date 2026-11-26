import { describe, expect, it } from 'vitest';
import type { EnergyReading } from '../src/db/schema';
import type { ReadingsRepository } from '../src/readings/readings.repository';
import type { HourlyReading, ReadingsQuery } from '../src/readings/readings.schemas';
import {
  getHourlyReadings,
  getReadingsPage,
  summarizeHours,
} from '../src/readings/readings.service';

const reading: EnergyReading = {
  id: '0b0e5a0e-6f0c-4c58-9a59-0e4a3c1d2f10',
  externalId: 'T00001',
  asset: 'Compressed air station',
  assetType: 'compressor',
  measuredAt: new Date('2026-11-16T00:00:00+01:00'),
  energyKwh: 169.1,
  priceEurMwh: 87.54,
  priceLevel: 'MEDIUM',
};

const hours: HourlyReading[] = [
  {
    hour: new Date('2026-11-16T00:00:00+01:00'),
    totalEnergyKwh: 600,
    priceEurMwh: 40,
    priceLevel: 'LOW',
  },
  {
    hour: new Date('2026-11-16T01:00:00+01:00'),
    totalEnergyKwh: 1000,
    priceEurMwh: 80,
    priceLevel: 'MEDIUM',
  },
  {
    hour: new Date('2026-11-16T02:00:00+01:00'),
    totalEnergyKwh: 400,
    priceEurMwh: 150,
    priceLevel: 'HIGH',
  },
];

function createFakeRepository(content: EnergyReading[], total: number): ReadingsRepository {
  return {
    findPage: async (): Promise<EnergyReading[]> => content,
    count: async (): Promise<number> => total,
    findHours: async (): Promise<HourlyReading[]> => hours,
  };
}

function createQuery(page: number, size: number): ReadingsQuery {
  return { page, size, sortBy: 'measuredAt', direction: 'asc' };
}

describe('getReadingsPage', () => {
  it('returns the content together with the paging information', async () => {
    const repository = createFakeRepository([reading], 21);

    const result = await getReadingsPage(repository, createQuery(2, 10));

    expect(result).toEqual({
      content: [reading],
      totalElements: 21,
      totalPages: 3,
      page: 2,
      size: 10,
    });
  });

  it('does not add an extra page when the total is an exact multiple of the size', async () => {
    const repository = createFakeRepository([reading], 20);

    const result = await getReadingsPage(repository, createQuery(0, 10));

    expect(result.totalPages).toBe(2);
  });

  it('reports zero pages for an empty table', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getReadingsPage(repository, createQuery(0, 10));

    expect(result.totalPages).toBe(0);
    expect(result.content).toEqual([]);
  });
});

describe('summarizeHours', () => {
  it('adds up the energy in MWh', () => {
    expect(summarizeHours(hours).totalEnergyMwh).toBe(2);
  });

  it('weights the average price by the energy used in each hour', () => {
    // Cost: 0.6 MWh * 40 + 1 MWh * 80 + 0.4 MWh * 150 = 164 EUR for 2 MWh.
    expect(summarizeHours(hours).averagePricePaidEurMwh).toBeCloseTo(82, 10);
  });

  it('reports the share of the energy that was used in HIGH price hours', () => {
    expect(summarizeHours(hours).highPriceEnergyShare).toBe(0.2);
  });

  it('reports a share of zero when no hour has a HIGH price', () => {
    const hoursWithoutHighPrice = hours.slice(0, 2);

    expect(summarizeHours(hoursWithoutHighPrice).highPriceEnergyShare).toBe(0);
  });
});

describe('getHourlyReadings', () => {
  it('returns the hours together with their summary', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getHourlyReadings(repository);

    expect(result).toEqual({ hours, summary: summarizeHours(hours) });
  });
});
