import { ref, type Ref } from 'vue';
import { fetchHourlyReadings } from './readings.api';
import type { AssetFilter, HourlyReadings, ReadingsRange } from './readings.types';

export interface HourlyReadingsState {
  hourlyReadings: Ref<HourlyReadings | null>;
  hasError: Ref<boolean>;
  loadHourlyReadings: () => Promise<void>;
}

/** Loads the summaries and the workday profile of the selected range and asset for the KPI row and the charts. */
export function useHourlyReadings(
  range: Ref<ReadingsRange>,
  asset: Ref<AssetFilter>,
): HourlyReadingsState {
  const hourlyReadings = ref<HourlyReadings | null>(null);
  const hasError = ref(false);

  async function loadHourlyReadings(): Promise<void> {
    try {
      hourlyReadings.value = await fetchHourlyReadings(range.value, asset.value);
      hasError.value = false;
    } catch (error) {
      console.error(error);
      hasError.value = true;
    }
  }

  return { hourlyReadings, hasError, loadHourlyReadings };
}
