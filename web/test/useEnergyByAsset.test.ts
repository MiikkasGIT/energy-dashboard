import { flushPromises } from '@vue/test-utils';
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
    totalEnergyMwh: 1.5,
    highPriceCostEur: 0,
    energyShare: 1,
  },
];

const assetsOfAllTime: AssetEnergyShare[] = [{ ...assets[0]!, totalEnergyMwh: 9 }];

describe('useEnergyByAsset', () => {
  beforeEach(() => {
    fetchEnergyByAssetMock.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('loads the assets of the range by itself and holds them once they have arrived', async () => {
    fetchEnergyByAssetMock.mockResolvedValue(assets);
    const state = useEnergyByAsset(ref<ReadingsRange>('28d'));

    expect(state.assets.value).toEqual([]);
    await flushPromises();

    expect(fetchEnergyByAssetMock).toHaveBeenCalledExactlyOnceWith(
      '28d',
      'totalEnergyMwh',
      'desc',
      expect.any(AbortSignal),
    );
    expect(state.assets.value).toEqual(assets);
    expect(state.hasError.value).toBe(false);
  });

  it('loads again when the range changes', async () => {
    fetchEnergyByAssetMock.mockResolvedValue(assets);
    const range = ref<ReadingsRange>('7d');
    useEnergyByAsset(range);

    range.value = 'all';
    await flushPromises();

    expect(fetchEnergyByAssetMock).toHaveBeenLastCalledWith(
      'all',
      'totalEnergyMwh',
      'desc',
      expect.any(AbortSignal),
    );
  });

  it('sorts another column ascending and loads the assets once more', async () => {
    fetchEnergyByAssetMock.mockResolvedValue(assets);
    const state = useEnergyByAsset(ref<ReadingsRange>('7d'));

    state.sortByColumn('asset');
    await flushPromises();

    expect(state.sortBy.value).toBe('asset');
    expect(state.direction.value).toBe('asc');
    expect(fetchEnergyByAssetMock).toHaveBeenCalledTimes(2);
    expect(fetchEnergyByAssetMock).toHaveBeenLastCalledWith(
      '7d',
      'asset',
      'asc',
      expect.any(AbortSignal),
    );
  });

  it('toggles the direction when the sorted column is clicked again', async () => {
    fetchEnergyByAssetMock.mockResolvedValue(assets);
    const state = useEnergyByAsset(ref<ReadingsRange>('7d'));

    state.sortByColumn('totalEnergyMwh');
    await flushPromises();
    expect(fetchEnergyByAssetMock).toHaveBeenLastCalledWith(
      '7d',
      'totalEnergyMwh',
      'asc',
      expect.any(AbortSignal),
    );

    state.sortByColumn('totalEnergyMwh');
    await flushPromises();
    expect(fetchEnergyByAssetMock).toHaveBeenLastCalledWith(
      '7d',
      'totalEnergyMwh',
      'desc',
      expect.any(AbortSignal),
    );
  });

  it('cancels the request before and ignores its answer when it arrives last', async () => {
    const firstResponse = Promise.withResolvers<AssetEnergyShare[]>();
    const secondResponse = Promise.withResolvers<AssetEnergyShare[]>();
    fetchEnergyByAssetMock.mockReturnValueOnce(firstResponse.promise);
    fetchEnergyByAssetMock.mockReturnValueOnce(secondResponse.promise);
    const range = ref<ReadingsRange>('7d');
    const state = useEnergyByAsset(range);

    range.value = 'all';
    await flushPromises();
    expect(fetchEnergyByAssetMock.mock.calls[0]![3].aborted).toBe(true);
    expect(fetchEnergyByAssetMock.mock.calls[1]![3].aborted).toBe(false);

    secondResponse.resolve(assetsOfAllTime);
    await flushPromises();
    firstResponse.resolve(assets);
    await flushPromises();

    expect(state.assets.value).toEqual(assetsOfAllTime);
  });

  it('reports an error when loading fails', async () => {
    fetchEnergyByAssetMock.mockRejectedValue(new Error('status 500'));
    const state = useEnergyByAsset(ref<ReadingsRange>('7d'));

    await flushPromises();

    expect(state.hasError.value).toBe(true);
    expect(state.assets.value).toEqual([]);
  });
});
