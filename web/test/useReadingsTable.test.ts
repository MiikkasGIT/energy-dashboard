import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchReadings } from '../src/readings/readings.api';
import type { ReadingsPage } from '../src/readings/readings.types';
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

  it('loads the first page sorted by time', async () => {
    const table = useReadingsTable();

    await table.loadReadings();

    expect(fetchReadingsMock).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'asc',
    });
    expect(table.readingsPage.value).toEqual(firstPage);
  });

  it('is loading until the page has arrived', async () => {
    const table = useReadingsTable();

    const loading = table.loadReadings();
    expect(table.isLoading.value).toBe(true);

    await loading;
    expect(table.isLoading.value).toBe(false);
  });

  it('sorts ascending on the first click on a column and descending on the second', async () => {
    const table = useReadingsTable();

    await table.sortByColumn('energyKwh');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'asc',
    });

    await table.sortByColumn('energyKwh');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'desc',
    });
    expect(table.direction.value).toBe('desc');
  });

  it('moves between pages and goes back to the first page when the sorting changes', async () => {
    const table = useReadingsTable();

    await table.goToNextPage();
    await table.goToNextPage();
    await table.goToPreviousPage();
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 1,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'asc',
    });

    await table.sortByColumn('asset');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'asset',
      direction: 'asc',
    });
  });

  it('reports an error when loading fails', async () => {
    fetchReadingsMock.mockRejectedValue(new Error('Loading readings failed with status 500'));
    const table = useReadingsTable();

    await table.loadReadings();

    expect(table.hasError.value).toBe(true);
    expect(table.isLoading.value).toBe(false);
  });
});
