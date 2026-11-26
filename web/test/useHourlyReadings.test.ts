import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchHourlyReadings } from '../src/readings/readings.api';
import type { HourlyReadings } from '../src/readings/readings.types';
import { useHourlyReadings } from '../src/readings/useHourlyReadings';

vi.mock('../src/readings/readings.api');

const fetchHourlyReadingsMock = vi.mocked(fetchHourlyReadings);

const hourlyReadings: HourlyReadings = {
  hours: [],
  summary: { totalEnergyMwh: 382, averagePricePaidEurMwh: 102.49, highPriceEnergyShare: 0.226 },
};

describe('useHourlyReadings', () => {
  beforeEach(() => {
    fetchHourlyReadingsMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('holds the hourly readings once they are loaded', async () => {
    fetchHourlyReadingsMock.mockResolvedValue(hourlyReadings);
    const state = useHourlyReadings();

    expect(state.hourlyReadings.value).toBeNull();
    await state.loadHourlyReadings();

    expect(state.hourlyReadings.value).toEqual(hourlyReadings);
    expect(state.hasError.value).toBe(false);
  });

  it('reports an error when loading fails', async () => {
    fetchHourlyReadingsMock.mockRejectedValue(new Error('status 500'));
    const state = useHourlyReadings();

    await state.loadHourlyReadings();

    expect(state.hasError.value).toBe(true);
    expect(state.hourlyReadings.value).toBeNull();
  });
});
