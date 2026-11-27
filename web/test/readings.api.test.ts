import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchEnergyByAsset, fetchHourlyReadings } from '../src/readings/readings.api';

function mockFetch(response: Response): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const signal = new AbortController().signal;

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

    const hourlyReadings = await fetchHourlyReadings('7d', null, signal);

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/hourly?range=7d', { signal });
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

    await fetchHourlyReadings('7d', 'Paint shop dryer', signal);

    expect(fetchMock).toHaveBeenCalledWith('/api/readings/hourly?range=7d&asset=Paint+shop+dryer', {
      signal,
    });
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchHourlyReadings('7d', null, signal)).rejects.toThrow('status 500');
  });
});

describe('fetchEnergyByAsset', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for the range and the sorting and returns the assets as the server sends them', async () => {
    const assetsJson = [
      {
        asset: 'Paint shop dryer',
        assetType: 'process_heat',
        totalEnergyMwh: 68.3083,
        highPriceCostEur: 0,
        energyShare: 1,
      },
    ];
    const fetchMock = mockFetch(Response.json(assetsJson));

    const assets = await fetchEnergyByAsset('all', 'highPriceCostEur', 'asc', signal);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/readings/by-asset?range=all&sortBy=highPriceCostEur&direction=asc',
      { signal },
    );
    expect(assets).toEqual(assetsJson);
  });

  it('throws when the server answers with an error', async () => {
    mockFetch(Response.json({ message: 'Internal server error' }, { status: 500 }));

    await expect(fetchEnergyByAsset('all', 'totalEnergyMwh', 'desc', signal)).rejects.toThrow(
      'status 500',
    );
  });
});
