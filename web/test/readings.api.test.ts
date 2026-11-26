import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchEnergyByAsset,
  fetchHourlyReadings,
  fetchReadings,
} from '../src/readings/readings.api';
import type { ReadingsQuery } from '../src/readings/readings.types';

const query: ReadingsQuery = {
  range: '28d',
  asset: null,
  page: 2,
  size: 10,
  sortBy: 'energyKwh',
  direction: 'desc',
};

const pageJson = {
  content: [
    {
      id: '0b0e5a0e-6f0c-4c58-9a59-0e4a3c1d2f10',
      externalId: 'R00002',
      asset: 'Compressed air station',
      assetType: 'compressor',
      measuredAt: '2026-11-15T23:00:00.000Z',
      energyKwh: 169.1,
      priceEurMwh: 87.54,
      priceLevel: 'MEDIUM',
    },
  ],
  totalElements: 21,
  totalPages: 3,
  page: 2,
  size: 10,
};

function mockFetch(response: Response): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('fetchReadings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends range, paging and sorting as query parameters', async () => {
    const fetchMock = mockFetch(Response.json(pageJson));

    await fetchReadings(query);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/readings?range=28d&page=2&size=10&sortBy=energyKwh&direction=desc',
    );
  });

  it('adds the asset to the query parameters when one is selected', async () => {
    const fetchMock = mockFetch(Response.json(pageJson));

    await fetchReadings({ ...query, asset: 'Paint shop dryer' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/readings?range=28d&page=2&size=10&sortBy=energyKwh&direction=desc&asset=Paint+shop+dryer',
    );
  });

  it('returns the page with the time as a Date', async () => {
    mockFetch(Response.json(pageJson));

    const page = await fetchReadings(query);

    expect(page.totalElements).toBe(21);
    expect(page.totalPages).toBe(3);
    expect(page.content[0]?.measuredAt).toEqual(new Date('2026-11-15T23:00:00.000Z'));
    expect(page.content[0]?.energyKwh).toBe(169.1);
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchReadings(query)).rejects.toThrow('status 500');
  });
});

const hourlyReadingsJson = {
  period: { start: '2026-11-15T23:00:00.000Z', end: '2026-11-22T22:00:00.000Z' },
  workdayProfile: [
    {
      hourOfDay: 0,
      averageEnergyKwh: 626.9,
      averagePriceEurMwh: 87.54,
      priceLevel: 'MEDIUM',
    },
  ],
  summary: {
    totalEnergyMwh: 0.6269,
    averagePricePaidEurMwh: 87.54,
    highPriceEnergyShare: 0,
    highPriceCostShare: 0,
  },
  previousSummary: null,
};

describe('fetchHourlyReadings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for the range and returns the period as Dates with the rest unchanged', async () => {
    const fetchMock = mockFetch(Response.json(hourlyReadingsJson));

    const hourlyReadings = await fetchHourlyReadings('7d', null);

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/hourly?range=7d');
    expect(hourlyReadings.period).toEqual({
      start: new Date('2026-11-15T23:00:00.000Z'),
      end: new Date('2026-11-22T22:00:00.000Z'),
    });
    expect(hourlyReadings.workdayProfile).toEqual(hourlyReadingsJson.workdayProfile);
    expect(hourlyReadings.summary).toEqual(hourlyReadingsJson.summary);
    expect(hourlyReadings.previousSummary).toBeNull();
  });

  it('asks for the selected asset only', async () => {
    const fetchMock = mockFetch(Response.json(hourlyReadingsJson));

    await fetchHourlyReadings('7d', 'Paint shop dryer');

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/hourly?range=7d&asset=Paint+shop+dryer');
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchHourlyReadings('7d', null)).rejects.toThrow('status 500');
  });
});

describe('fetchEnergyByAsset', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for the range and returns the assets as the server sends them', async () => {
    const assetsJson = [
      {
        asset: 'Paint shop dryer',
        assetType: 'process_heat',
        totalEnergyKwh: 68308.3,
        highPriceCostEur: 0,
        energyShare: 1,
      },
    ];
    const fetchMock = mockFetch(Response.json(assetsJson));

    const assets = await fetchEnergyByAsset('all');

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/by-asset?range=all');
    expect(assets).toEqual(assetsJson);
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchEnergyByAsset('all')).rejects.toThrow('status 500');
  });
});
