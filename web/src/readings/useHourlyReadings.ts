import { ref, type Ref } from 'vue';
import { fetchHourlyReadings } from './readings.api';
import type { HourlyReadings } from './readings.types';

export interface HourlyReadingsState {
  hourlyReadings: Ref<HourlyReadings | null>;
  hasError: Ref<boolean>;
  loadHourlyReadings: () => Promise<void>;
}

/** Loads the hourly totals and their summary for the KPI row and the chart. */
export function useHourlyReadings(): HourlyReadingsState {
  const hourlyReadings = ref<HourlyReadings | null>(null);
  const hasError = ref(false);

  async function loadHourlyReadings(): Promise<void> {
    try {
      hourlyReadings.value = await fetchHourlyReadings();
      hasError.value = false;
    } catch (error) {
      console.error(error);
      hasError.value = true;
    }
  }

  return { hourlyReadings, hasError, loadHourlyReadings };
}
