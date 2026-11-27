import { flushPromises } from '@vue/test-utils';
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

const allReadings: HourlyReadings = {
  ...hourlyReadings,
  summary: { ...hourlyReadings.summary, totalEnergyMwh: 2500 },
};

describe('useHourlyReadings', () => {
  beforeEach(() => {
    fetchHourlyReadingsMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('loads the hourly readings by itself and holds them once they have arrived', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const state = useHourlyReadings(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    expect(state.hourlyReadings.value).toBeNull();
    await flushPromises();

    expect(fetchHourlyReadingsMock).toHaveBeenCalledExactlyOnceWith(
      '7d',
      null,
      expect.any(AbortSignal),
    );
    expect(state.hourlyReadings.value).toEqual(hourlyReadings);
    expect(state.hasError.value).toBe(false);
  });

  it('loads again when the range changes', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const range = ref<ReadingsRange>('7d');
    useHourlyReadings(range, ref<AssetFilter>(null));

    range.value = 'all';
    await flushPromises();

    expect(fetchHourlyReadingsMock).toHaveBeenCalledTimes(2);
    expect(fetchHourlyReadingsMock).toHaveBeenLastCalledWith('all', null, expect.any(AbortSignal));
  });

  it('loads again when the asset changes', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const asset = ref<AssetFilter>(null);
    useHourlyReadings(ref<ReadingsRange>('7d'), asset);

    asset.value = 'Paint shop dryer';
    await flushPromises();

    expect(fetchHourlyReadingsMock).toHaveBeenLastCalledWith(
      '7d',
      'Paint shop dryer',
      expect.any(AbortSignal),
    );
  });

  it('cancels the request before and ignores its answer when it arrives last', async () => {
    const firstResponse = Promise.withResolvers<HourlyReadings>();
    const secondResponse = Promise.withResolvers<HourlyReadings>();
    fetchHourlyReadingsMock.mockReturnValueOnce(firstResponse.promise);
    fetchHourlyReadingsMock.mockReturnValueOnce(secondResponse.promise);
    const range = ref<ReadingsRange>('7d');
    const state = useHourlyReadings(range, ref<AssetFilter>(null));

    range.value = 'all';
    await flushPromises();
    const firstSignal = fetchHourlyReadingsMock.mock.calls[0]![2];
    const secondSignal = fetchHourlyReadingsMock.mock.calls[1]![2];
    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);

    secondResponse.resolve(allReadings);
    await flushPromises();
    firstResponse.resolve(hourlyReadings);
    await flushPromises();

    expect(state.hourlyReadings.value).toEqual(allReadings);
  });

  it('does not report an error for a request that was cancelled', async () => {
    const firstResponse = Promise.withResolvers<HourlyReadings>();
    fetchHourlyReadingsMock.mockReturnValueOnce(firstResponse.promise);
    fetchHourlyReadingsMock.mockResolvedValueOnce(allReadings);
    const range = ref<ReadingsRange>('7d');
    const state = useHourlyReadings(range, ref<AssetFilter>(null));

    range.value = 'all';
    await flushPromises();
    firstResponse.reject(new DOMException('The operation was aborted.', 'AbortError'));
    await flushPromises();

    expect(state.hasError.value).toBe(false);
    expect(state.hourlyReadings.value).toEqual(allReadings);
  });

  it('reports an error when loading fails', async () => {
    fetchHourlyReadingsMock.mockRejectedValue(new Error('status 500'));
    const state = useHourlyReadings(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await flushPromises();

    expect(state.hasError.value).toBe(true);
    expect(state.hourlyReadings.value).toBeNull();
  });
});
