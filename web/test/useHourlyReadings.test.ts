import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchHourlyReadings } from '../src/readings/readings.api';
import type { AssetFilter, HourlyReadings, ReadingsRange } from '../src/readings/readings.types';
import { useHourlyReadings } from '../src/readings/useHourlyReadings';

vi.mock('../src/readings/readings.api');

const fetchHourlyReadingsMock = vi.mocked(fetchHourlyReadings);

const hourlyReadings: HourlyReadings = {
  period: {
    start: new Date('2026-11-15T23:00:00.000Z'),
    end: new Date('2026-11-22T22:00:00.000Z'),
  },
  workdayProfile: [],
  summary: {
    totalEnergyMwh: 382,
    averagePricePaidEurMwh: 102.49,
    highPriceEnergyShare: 0.226,
    highPriceCostShare: 0.324,
  },
  previousSummary: null,
};

describe('useHourlyReadings', () => {
  beforeEach(() => {
    fetchHourlyReadingsMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('holds the hourly readings once they are loaded', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const range = ref<ReadingsRange>('7d');
    const state = useHourlyReadings(range, ref<AssetFilter>(null));

    expect(state.hourlyReadings.value).toBeNull();
    await state.loadHourlyReadings();

    expect(fetchHourlyReadingsMock).toHaveBeenLastCalledWith('7d', null);
    expect(state.hourlyReadings.value).toEqual(hourlyReadings);
    expect(state.hasError.value).toBe(false);
  });

  it('loads the range that is selected at the time of loading', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const range = ref<ReadingsRange>('7d');
    const state = useHourlyReadings(range, ref<AssetFilter>(null));

    range.value = 'all';
    await state.loadHourlyReadings();

    expect(fetchHourlyReadingsMock).toHaveBeenLastCalledWith('all', null);
  });

  it('loads the asset that is selected at the time of loading', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const asset = ref<AssetFilter>(null);
    const state = useHourlyReadings(ref<ReadingsRange>('7d'), asset);

    asset.value = 'Paint shop dryer';
    await state.loadHourlyReadings();

    expect(fetchHourlyReadingsMock).toHaveBeenLastCalledWith('7d', 'Paint shop dryer');
  });

  it('reports an error when loading fails', async () => {
    fetchHourlyReadingsMock.mockRejectedValue(new Error('status 500'));
    const state = useHourlyReadings(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await state.loadHourlyReadings();

    expect(state.hasError.value).toBe(true);
    expect(state.hourlyReadings.value).toBeNull();
  });
});
