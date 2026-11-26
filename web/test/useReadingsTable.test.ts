import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchReadings } from '../src/readings/readings.api';
import type { AssetFilter, ReadingsPage, ReadingsRange } from '../src/readings/readings.types';
import { useReadingsTable } from '../src/readings/useReadingsTable';

vi.mock('../src/readings/readings.api');

const fetchReadingsMock = vi.mocked(fetchReadings);

const firstPage: ReadingsPage = {
  content: [],
  totalElements: 25,
  totalPages: 3,
  page: 0,
  size: 10,
};

describe('useReadingsTable', () => {
  beforeEach(() => {
    fetchReadingsMock.mockReset();
    fetchReadingsMock.mockResolvedValue(firstPage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('loads the first page of the range sorted by time, the latest first', async () => {
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await table.loadReadings();

    expect(fetchReadingsMock).toHaveBeenCalledWith({
      range: '7d',
      asset: null,
      page: 0,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'desc',
    });
    expect(table.readingsPage.value).toEqual(firstPage);
  });

  it('is loading until the page has arrived', async () => {
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    const loading = table.loadReadings();
    expect(table.isLoading.value).toBe(true);

    await loading;
    expect(table.isLoading.value).toBe(false);
  });

  it('sorts ascending on the first click on a column and descending on the second', async () => {
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await table.sortByColumn('energyKwh');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '7d',
      asset: null,
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'asc',
    });

    await table.sortByColumn('energyKwh');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '7d',
      asset: null,
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'desc',
    });
    expect(table.direction.value).toBe('desc');
  });

  it('sorts by time ascending on the first click on the time column', async () => {
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await table.sortByColumn('measuredAt');

    expect(table.direction.value).toBe('asc');
  });

  it('moves between pages and goes back to the first page when the sorting changes', async () => {
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await table.goToNextPage();
    await table.goToNextPage();
    await table.goToPreviousPage();
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '7d',
      asset: null,
      page: 1,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'desc',
    });

    await table.sortByColumn('asset');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '7d',
      asset: null,
      page: 0,
      size: 10,
      sortBy: 'asset',
      direction: 'asc',
    });
  });

  it('goes back to the first page of the newly selected range', async () => {
    const range = ref<ReadingsRange>('7d');
    const table = useReadingsTable(range, ref<AssetFilter>(null));
    await table.goToNextPage();

    range.value = '28d';
    await table.loadFirstPage();

    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '28d',
      asset: null,
      page: 0,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'desc',
    });
  });

  it('goes back to the first page of the newly selected asset', async () => {
    const asset = ref<AssetFilter>(null);
    const table = useReadingsTable(ref<ReadingsRange>('7d'), asset);
    await table.goToNextPage();

    asset.value = 'Paint shop dryer';
    await table.loadFirstPage();

    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      range: '7d',
      asset: 'Paint shop dryer',
      page: 0,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'desc',
    });
  });

  it('reports an error when loading fails', async () => {
    fetchReadingsMock.mockRejectedValue(new Error('Loading readings failed with status 500'));
    const table = useReadingsTable(ref<ReadingsRange>('7d'), ref<AssetFilter>(null));

    await table.loadReadings();

    expect(table.hasError.value).toBe(true);
    expect(table.isLoading.value).toBe(false);
  });
});
