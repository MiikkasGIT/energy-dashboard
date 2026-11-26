import { ref, type Ref } from 'vue';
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
  loadEnergyByAsset: () => Promise<void>;
  sortByColumn: (field: AssetSortField) => Promise<void>;
}

/** Holds the sorting of "Consumption by asset" and loads the assets of the selected range in that order. */
export function useEnergyByAsset(range: Ref<ReadingsRange>): EnergyByAssetState {
  const assets = ref<AssetEnergyShare[]>([]);
  const hasError = ref(false);
  const sortBy = ref<AssetSortField>('totalEnergyKwh');
  const direction = ref<SortDirection>('desc');

  async function loadEnergyByAsset(): Promise<void> {
    try {
      assets.value = await fetchEnergyByAsset(range.value, sortBy.value, direction.value);
      hasError.value = false;
    } catch (error) {
      console.error(error);
      hasError.value = true;
    }
  }

  async function sortByColumn(field: AssetSortField): Promise<void> {
    if (sortBy.value !== field) {
      sortBy.value = field;
      direction.value = 'asc';
    } else if (direction.value === 'asc') {
      direction.value = 'desc';
    } else {
      direction.value = 'asc';
    }
    await loadEnergyByAsset();
  }

  return { assets, hasError, sortBy, direction, loadEnergyByAsset, sortByColumn };
}
