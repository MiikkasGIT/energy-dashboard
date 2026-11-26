import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchEnergyByAsset } from '../src/readings/readings.api';
import type { AssetEnergyShare, ReadingsRange } from '../src/readings/readings.types';
import { useEnergyByAsset } from '../src/readings/useEnergyByAsset';

vi.mock('../src/readings/readings.api');

const fetchEnergyByAssetMock = vi.mocked(fetchEnergyByAsset);

const assets: AssetEnergyShare[] = [
  {
    asset: 'Induction furnace 1',
    assetType: 'furnace',
    totalEnergyKwh: 1500,
    highPriceEnergyKwh: 0,
    energyShare: 1,
    highPriceEnergyShare: 0,
  },
];

describe('useEnergyByAsset', () => {
  beforeEach(() => {
    fetchEnergyByAssetMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('holds the assets of the range once they are loaded', async () => {
    fetchEnergyByAssetMock.mockResolvedValue(assets);
    const state = useEnergyByAsset(ref<ReadingsRange>('28d'));

    expect(state.assets.value).toEqual([]);
    await state.loadEnergyByAsset();

    expect(fetchEnergyByAssetMock).toHaveBeenCalledWith('28d');
    expect(state.assets.value).toEqual(assets);
    expect(state.hasError.value).toBe(false);
  });

  it('reports an error when loading fails', async () => {
    fetchEnergyByAssetMock.mockRejectedValue(new Error('status 500'));
    const state = useEnergyByAsset(ref<ReadingsRange>('7d'));

    await state.loadEnergyByAsset();

    expect(state.hasError.value).toBe(true);
    expect(state.assets.value).toEqual([]);
  });
});
