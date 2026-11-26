import { ref, type Ref } from 'vue';
import { fetchReadings } from './readings.api';
import type {
  AssetFilter,
  ReadingsPage,
  ReadingsQuery,
  ReadingsRange,
  SortDirection,
  SortField,
} from './readings.types';

const PAGE_SIZE = 10;

export interface ReadingsTableState {
  readingsPage: Ref<ReadingsPage | null>;
  isLoading: Ref<boolean>;
  hasError: Ref<boolean>;
  sortBy: Ref<SortField>;
  direction: Ref<SortDirection>;
  loadReadings: () => Promise<void>;
  loadFirstPage: () => Promise<void>;
  sortByColumn: (field: SortField) => Promise<void>;
  goToPreviousPage: () => Promise<void>;
  goToNextPage: () => Promise<void>;
}

/** Holds the sorting and paging of the readings table and loads the matching page of the selected range and asset. */
export function useReadingsTable(
  range: Ref<ReadingsRange>,
  asset: Ref<AssetFilter>,
): ReadingsTableState {
  const readingsPage = ref<ReadingsPage | null>(null);
  const isLoading = ref(false);
  const hasError = ref(false);
  const pageNumber = ref(0);
  const sortBy = ref<SortField>('measuredAt');
  const direction = ref<SortDirection>('desc');

  async function loadReadings(): Promise<void> {
    const query: ReadingsQuery = {
      range: range.value,
      asset: asset.value,
      page: pageNumber.value,
      size: PAGE_SIZE,
      sortBy: sortBy.value,
      direction: direction.value,
    };

    isLoading.value = true;
    try {
      readingsPage.value = await fetchReadings(query);
      hasError.value = false;
    } catch (error) {
      console.error(error);
      hasError.value = true;
    } finally {
      isLoading.value = false;
    }
  }

  async function loadFirstPage(): Promise<void> {
    pageNumber.value = 0;
    await loadReadings();
  }

  async function sortByColumn(field: SortField): Promise<void> {
    if (sortBy.value !== field) {
      sortBy.value = field;
      direction.value = 'asc';
    } else if (direction.value === 'asc') {
      direction.value = 'desc';
    } else {
      direction.value = 'asc';
    }
    await loadFirstPage();
  }

  async function goToPreviousPage(): Promise<void> {
    pageNumber.value -= 1;
    await loadReadings();
  }

  async function goToNextPage(): Promise<void> {
    pageNumber.value += 1;
    await loadReadings();
  }

  return {
    readingsPage,
    isLoading,
    hasError,
    sortBy,
    direction,
    loadReadings,
    loadFirstPage,
    sortByColumn,
    goToPreviousPage,
    goToNextPage,
  };
}
