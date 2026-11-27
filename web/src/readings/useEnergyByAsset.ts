import { onWatcherCleanup, ref, watch, type Ref } from 'vue';
import { fetchEnergyByAsset } from './readings.api';
import type {
  AssetEnergyShare,
  AssetSortField,
  ReadingsRange,
  SortDirection,
} from './readings.types';

export interface EnergyByAssetState {
  assets: Ref<AssetEnergyShare[]>;
  hasError: Ref<boolean>;
  sortBy: Ref<AssetSortField>;
  direction: Ref<SortDirection>;
  sortByColumn: (field: AssetSortField) => void;
}

/**
 * Holds the sorting of "Consumption by asset" and loads the assets in that order, again whenever
 * the range or the sorting changes.
 */
export function useEnergyByAsset(range: Ref<ReadingsRange>): EnergyByAssetState {
  const assets = ref<AssetEnergyShare[]>([]);
  const hasError = ref(false);
  const sortBy = ref<AssetSortField>('totalEnergyMwh');
  const direction = ref<SortDirection>('desc');

  async function loadEnergyByAsset(
    rangeToLoad: ReadingsRange,
    sortByToLoad: AssetSortField,
    directionToLoad: SortDirection,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const loadedAssets = await fetchEnergyByAsset(
        rangeToLoad,
        sortByToLoad,
        directionToLoad,
        signal,
      );
      if (signal.aborted) {
        return;
      }
      assets.value = loadedAssets;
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
    [range, sortBy, direction],
    ([rangeToLoad, sortByToLoad, directionToLoad]: [
      ReadingsRange,
      AssetSortField,
      SortDirection,
    ]): void => {
      const controller = new AbortController();
      onWatcherCleanup((): void => {
        controller.abort();
      });
      void loadEnergyByAsset(rangeToLoad, sortByToLoad, directionToLoad, controller.signal);
    },
    { immediate: true },
  );

  function sortByColumn(field: AssetSortField): void {
    if (sortBy.value !== field) {
      sortBy.value = field;
      direction.value = 'asc';
    } else if (direction.value === 'asc') {
      direction.value = 'desc';
    } else {
      direction.value = 'asc';
    }
  }

  return { assets, hasError, sortBy, direction, sortByColumn };
}
