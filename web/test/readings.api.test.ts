import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchHourlyReadings, fetchReadings } from '../src/readings/readings.api';
import type { ReadingsQuery } from '../src/readings/readings.types';

const query: ReadingsQuery = { page: 2, size: 10, sortBy: 'energyKwh', direction: 'desc' };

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

  it('sends paging and sorting as query parameters', async () => {
    const fetchMock = mockFetch(Response.json(pageJson));

    await fetchReadings(query);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/readings?page=2&size=10&sortBy=energyKwh&direction=desc',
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
  hours: [
    {
      hour: '2026-11-15T23:00:00.000Z',
      totalEnergyKwh: 626.9,
      priceEurMwh: 87.54,
      priceLevel: 'MEDIUM',
    },
  ],
  summary: { totalEnergyMwh: 0.6269, averagePricePaidEurMwh: 87.54, highPriceEnergyShare: 0 },
};

describe('fetchHourlyReadings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the hours with the hour as a Date and the summary', async () => {
    const fetchMock = mockFetch(Response.json(hourlyReadingsJson));

    const hourlyReadings = await fetchHourlyReadings();

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/hourly');
    expect(hourlyReadings.hours[0]?.hour).toEqual(new Date('2026-11-15T23:00:00.000Z'));
    expect(hourlyReadings.hours[0]?.totalEnergyKwh).toBe(626.9);
    expect(hourlyReadings.summary).toEqual(hourlyReadingsJson.summary);
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchHourlyReadings()).rejects.toThrow('status 500');
  });
});
