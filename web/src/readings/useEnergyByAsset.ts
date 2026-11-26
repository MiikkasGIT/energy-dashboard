import { ref, type Ref } from 'vue';
import { fetchEnergyByAsset } from './readings.api';
import type { AssetEnergyShare, ReadingsRange } from './readings.types';

export interface EnergyByAssetState {
  assets: Ref<AssetEnergyShare[]>;
  hasError: Ref<boolean>;
  loadEnergyByAsset: () => Promise<void>;
}

/** Loads the total energy of every asset in the selected range for the "Energy by asset" module. */
export function useEnergyByAsset(range: Ref<ReadingsRange>): EnergyByAssetState {
  const assets = ref<AssetEnergyShare[]>([]);
  const hasError = ref(false);

  async function loadEnergyByAsset(): Promise<void> {
    try {
      assets.value = await fetchEnergyByAsset(range.value);
      hasError.value = false;
    } catch (error) {
      console.error(error);
      hasError.value = true;
    }
  }

  return { assets, hasError, loadEnergyByAsset };
}
