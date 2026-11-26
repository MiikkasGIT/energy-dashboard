import { describe, expect, it } from 'vitest';
import type { EnergyReading } from '../src/db/schema';
import type { ReadingsRepository } from '../src/readings/readings.repository';
import type {
  AssetEnergy,
  AssetFilter,
  HourlyReading,
  ReadingsQuery,
  TimeWindow,
} from '../src/readings/readings.schemas';
import {
  addEnergyShares,
  averageWorkdayProfile,
  calculatePreviousWindow,
  calculateWindow,
  getEnergyByAsset,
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

const assets: AssetEnergy[] = [
  {
    asset: 'Induction furnace 1',
    assetType: 'furnace',
    totalEnergyKwh: 1500,
    highPriceCostEur: 45,
  },
  { asset: 'Forklift charging', assetType: 'charging', totalEnergyKwh: 500, highPriceCostEur: 0 },
];

// Eight weeks of data, Mon 28 Sep 0:00 to Sun 22 Nov 23:00 in the local time of the plant.
const dataPeriod: TimeWindow = {
  start: new Date('2026-09-28T00:00:00+02:00'),
  end: new Date('2026-11-22T23:00:00+01:00'),
};

const lastWeek: TimeWindow = {
  start: new Date('2026-11-16T00:00:00+01:00'),
  end: new Date('2026-11-22T23:00:00+01:00'),
};

const weekBeforeLast: TimeWindow = {
  start: new Date('2026-11-09T00:00:00+01:00'),
  end: new Date('2026-11-15T23:00:00+01:00'),
};

const previousHours: HourlyReading[] = [
  {
    hour: new Date('2026-11-09T00:00:00+01:00'),
    totalEnergyKwh: 4000,
    priceEurMwh: 50,
    priceLevel: 'MEDIUM',
  },
];

interface FakeRepository extends ReadingsRepository {
  /** Every window the service asked for, in the order of the calls. */
  requestedWindows: TimeWindow[];
  /** The asset filter of every call, in the same order. */
  requestedAssets: AssetFilter[];
}

function createFakeRepository(content: EnergyReading[], total: number): FakeRepository {
  const requestedWindows: TimeWindow[] = [];
  const requestedAssets: AssetFilter[] = [];

  return {
    requestedWindows,
    requestedAssets,
    findDataPeriod: async (): Promise<TimeWindow> => dataPeriod,
    findAssetNames: async (): Promise<string[]> => ['Induction furnace 1', 'Forklift charging'],
    findPage: async (
      query: ReadingsQuery,
      window: TimeWindow,
      asset: AssetFilter,
    ): Promise<EnergyReading[]> => {
      requestedWindows.push(window);
      requestedAssets.push(asset);
      return content;
    },
    count: async (window: TimeWindow, asset: AssetFilter): Promise<number> => {
      requestedWindows.push(window);
      requestedAssets.push(asset);
      return total;
    },
    findHours: async (window: TimeWindow, asset: AssetFilter): Promise<HourlyReading[]> => {
      requestedWindows.push(window);
      requestedAssets.push(asset);
      if (window.end.getTime() === dataPeriod.end.getTime()) {
        return hours;
      }
      return previousHours;
    },
    findAssets: async (window: TimeWindow, asset: AssetFilter): Promise<AssetEnergy[]> => {
      requestedWindows.push(window);
      requestedAssets.push(asset);
      return assets;
    },
  };
}

function createQuery(page: number, size: number): ReadingsQuery {
  return { range: '7d', page, size, sortBy: 'measuredAt', direction: 'asc' };
}

describe('calculateWindow', () => {
  it('ends with the latest hour in the data and covers the last 7 days', () => {
    expect(calculateWindow('7d', dataPeriod)).toEqual(lastWeek);
  });

  it('covers the last 28 days', () => {
    expect(calculateWindow('28d', dataPeriod)).toEqual({
      start: new Date('2026-10-26T00:00:00+01:00'),
      end: new Date('2026-11-22T23:00:00+01:00'),
    });
  });

  it('covers all the data for the range "all"', () => {
    expect(calculateWindow('all', dataPeriod)).toEqual(dataPeriod);
  });
});

describe('calculatePreviousWindow', () => {
  it('returns the 7 days right before the window', () => {
    expect(calculatePreviousWindow('7d', lastWeek)).toEqual(weekBeforeLast);
  });

  it('returns the 28 days right before the window', () => {
    const window = calculateWindow('28d', dataPeriod);

    // 28 days are 672 hours. The clocks go back on 25 Oct, so the first of them is 1:00 local time.
    expect(calculatePreviousWindow('28d', window)).toEqual({
      start: new Date('2026-09-28T01:00:00+02:00'),
      end: new Date('2026-10-25T23:00:00+01:00'),
    });
  });

  it('returns no previous window for the range "all"', () => {
    expect(calculatePreviousWindow('all', dataPeriod)).toBeNull();
  });
});

describe('getReadingsPage', () => {
  it('returns the content together with the paging information', async () => {
    const repository = createFakeRepository([reading], 21);

    const result = await getReadingsPage(repository, createQuery(2, 10), undefined);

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

    const result = await getReadingsPage(repository, createQuery(0, 10), undefined);

    expect(result.totalPages).toBe(2);
  });

  it('reports zero pages for an empty table', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getReadingsPage(repository, createQuery(0, 10), undefined);

    expect(result.totalPages).toBe(0);
    expect(result.content).toEqual([]);
  });

  it('reads and counts only the readings inside the window of the range', async () => {
    const repository = createFakeRepository([reading], 21);

    await getReadingsPage(repository, createQuery(0, 10), undefined);

    expect(repository.requestedWindows).toEqual([lastWeek, lastWeek]);
  });
});

describe('the asset filter', () => {
  it('reads and counts the page of all assets when no asset is given', async () => {
    const repository = createFakeRepository([reading], 21);

    await getReadingsPage(repository, createQuery(0, 10), undefined);

    expect(repository.requestedAssets).toEqual([undefined, undefined]);
  });

  it('reads and counts only the page of the given asset', async () => {
    const repository = createFakeRepository([reading], 21);

    await getReadingsPage(repository, createQuery(0, 10), 'Induction furnace 1');

    expect(repository.requestedAssets).toEqual(['Induction furnace 1', 'Induction furnace 1']);
  });

  it('reads the hours of the given asset for the summary and for the previous summary', async () => {
    const repository = createFakeRepository([], 0);

    await getHourlyReadings(repository, '7d', 'Induction furnace 1');

    expect(repository.requestedWindows).toEqual([lastWeek, weekBeforeLast]);
    expect(repository.requestedAssets).toEqual(['Induction furnace 1', 'Induction furnace 1']);
  });

  it('reads the energy of the given asset only', async () => {
    const repository = createFakeRepository([], 0);

    await getEnergyByAsset(repository, '7d', 'Forklift charging');

    expect(repository.requestedAssets).toEqual(['Forklift charging']);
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

  it('reports the share of the cost that fell on HIGH price hours', () => {
    // 60 EUR of the 164 EUR were spent in the HIGH price hour.
    expect(summarizeHours(hours).highPriceCostShare).toBeCloseTo(60 / 164, 10);
  });

  it('reports a share of zero when no hour has a HIGH price', () => {
    const hoursWithoutHighPrice = hours.slice(0, 2);

    expect(summarizeHours(hoursWithoutHighPrice).highPriceEnergyShare).toBe(0);
    expect(summarizeHours(hoursWithoutHighPrice).highPriceCostShare).toBe(0);
  });
});

describe('averageWorkdayProfile', () => {
  it('averages energy and price of the same hour of the day, 0:00 first', () => {
    const workdayProfile = averageWorkdayProfile([
      {
        hour: new Date('2026-11-09T18:00:00+01:00'),
        totalEnergyKwh: 3000,
        priceEurMwh: 150,
        priceLevel: 'HIGH',
      },
      {
        hour: new Date('2026-11-10T18:00:00+01:00'),
        totalEnergyKwh: 3400,
        priceEurMwh: 170,
        priceLevel: 'HIGH',
      },
      {
        hour: new Date('2026-11-10T03:00:00+01:00'),
        totalEnergyKwh: 600,
        priceEurMwh: 40,
        priceLevel: 'LOW',
      },
      // Summer time: 18:00 local time is two hours ahead of UTC here.
      {
        hour: new Date('2026-10-19T18:00:00+02:00'),
        totalEnergyKwh: 3200,
        priceEurMwh: 100,
        priceLevel: 'MEDIUM',
      },
    ]);

    expect(workdayProfile).toEqual([
      { hourOfDay: 3, averageEnergyKwh: 600, averagePriceEurMwh: 40, priceLevel: 'LOW' },
      { hourOfDay: 18, averageEnergyKwh: 3200, averagePriceEurMwh: 140, priceLevel: 'HIGH' },
    ]);
  });

  it('leaves out Saturday and Sunday, counted in the local time of the plant', () => {
    const workdayProfile = averageWorkdayProfile([
      // Friday 23:00 and Monday 0:00 in the plant, both still on the weekend in UTC or the other way round.
      {
        hour: new Date('2026-11-20T22:00:00.000Z'),
        totalEnergyKwh: 500,
        priceEurMwh: 60,
        priceLevel: 'MEDIUM',
      },
      {
        hour: new Date('2026-11-15T23:00:00.000Z'),
        totalEnergyKwh: 600,
        priceEurMwh: 40,
        priceLevel: 'LOW',
      },
      // Saturday 0:00 and Sunday 23:00 in the plant.
      {
        hour: new Date('2026-11-20T23:00:00.000Z'),
        totalEnergyKwh: 9000,
        priceEurMwh: 900,
        priceLevel: 'HIGH',
      },
      {
        hour: new Date('2026-11-22T22:00:00.000Z'),
        totalEnergyKwh: 9000,
        priceEurMwh: 900,
        priceLevel: 'HIGH',
      },
    ]);

    expect(workdayProfile).toEqual([
      { hourOfDay: 0, averageEnergyKwh: 600, averagePriceEurMwh: 40, priceLevel: 'LOW' },
      { hourOfDay: 23, averageEnergyKwh: 500, averagePriceEurMwh: 60, priceLevel: 'MEDIUM' },
    ]);
  });

  it.each([
    [['HIGH', 'HIGH', 'MEDIUM', 'LOW'], 'MEDIUM'],
    [['HIGH', 'HIGH', 'HIGH', 'LOW'], 'HIGH'],
    [['LOW', 'LOW', 'LOW', 'HIGH'], 'LOW'],
    [['LOW', 'LOW', 'MEDIUM', 'MEDIUM'], 'MEDIUM'],
  ] as const)('gives %j the price level %s', (priceLevels, expectedPriceLevel) => {
    const sameHourOnFourMondays: HourlyReading[] = [];
    for (let week = 0; week < priceLevels.length; week += 1) {
      sameHourOnFourMondays.push({
        hour: new Date(Date.UTC(2026, 10, 2 + week * 7, 12)),
        totalEnergyKwh: 1000,
        priceEurMwh: 100,
        priceLevel: priceLevels[week]!,
      });
    }

    expect(averageWorkdayProfile(sameHourOnFourMondays)[0]!.priceLevel).toBe(expectedPriceLevel);
  });
});

describe('getHourlyReadings', () => {
  it('returns the period, the workday profile and the summary of the range', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getHourlyReadings(repository, '7d', undefined);

    expect(result.period).toEqual(lastWeek);
    expect(result.workdayProfile).toEqual(averageWorkdayProfile(hours));
    expect(result.summary).toEqual(summarizeHours(hours));
  });

  it('returns the summary of the period right before as previousSummary', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getHourlyReadings(repository, '7d', undefined);

    expect(repository.requestedWindows).toEqual([lastWeek, weekBeforeLast]);
    expect(result.previousSummary).toEqual({
      totalEnergyMwh: 4,
      averagePricePaidEurMwh: 50,
      highPriceEnergyShare: 0,
      highPriceCostShare: 0,
    });
  });

  it('returns no previousSummary for the range "all"', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getHourlyReadings(repository, 'all', undefined);

    expect(repository.requestedWindows).toEqual([dataPeriod]);
    expect(result.previousSummary).toBeNull();
  });
});

describe('addEnergyShares', () => {
  it('adds the share of the total energy to every asset and keeps the order', () => {
    const assetsWithShare = addEnergyShares(assets);

    expect(assetsWithShare[0]).toMatchObject({ asset: 'Induction furnace 1', energyShare: 0.75 });
    expect(assetsWithShare[1]).toMatchObject({ asset: 'Forklift charging', energyShare: 0.25 });
  });

  it('keeps the cost in HIGH price hours of every asset', () => {
    const assetsWithShare = addEnergyShares(assets);

    expect(assetsWithShare[0]!.highPriceCostEur).toBe(45);
    expect(assetsWithShare[1]!.highPriceCostEur).toBe(0);
  });
});

describe('getEnergyByAsset', () => {
  it('returns the assets of the range with their shares', async () => {
    const repository = createFakeRepository([], 0);

    const result = await getEnergyByAsset(repository, '28d', undefined);

    expect(result).toEqual(addEnergyShares(assets));
    expect(repository.requestedWindows).toEqual([calculateWindow('28d', dataPeriod)]);
  });
});
