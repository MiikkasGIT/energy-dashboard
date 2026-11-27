import { onWatcherCleanup, ref, watch, type Ref } from 'vue';
import { fetchHourlyReadings } from './readings.api';
import type { AssetFilter, HourlyReadings, ReadingsRange } from './readings.types';

export interface HourlyReadingsState {
  hourlyReadings: Ref<HourlyReadings | null>;
  hasError: Ref<boolean>;
}

/**
 * Loads the summaries and the workday profile for the KPI row and the charts, again whenever the
 * range or the asset changes.
 */
export function useHourlyReadings(
  range: Ref<ReadingsRange>,
  asset: Ref<AssetFilter>,
): HourlyReadingsState {
  const hourlyReadings = ref<HourlyReadings | null>(null);
  const hasError = ref(false);

  async function loadHourlyReadings(
    rangeToLoad: ReadingsRange,
    assetToLoad: AssetFilter,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const loadedReadings = await fetchHourlyReadings(rangeToLoad, assetToLoad, signal);
      if (signal.aborted) {
        return;
      }
      hourlyReadings.value = loadedReadings;
      hasError.value = false;
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      console.error(error);
      hasError.value = true;
    }
  }

  // A newer selection cancels the request before it, so an older answer never replaces a newer one.
  watch(
    [range, asset],
    ([rangeToLoad, assetToLoad]: [ReadingsRange, AssetFilter]): void => {
      const controller = new AbortController();
      onWatcherCleanup((): void => {
        controller.abort();
      });
      void loadHourlyReadings(rangeToLoad, assetToLoad, controller.signal);
    },
    { immediate: true },
  );

  return { hourlyReadings, hasError };
}
