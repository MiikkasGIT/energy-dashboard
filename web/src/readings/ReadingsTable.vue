<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { fetchReadings } from './readings.api';
import type {
  PriceLevel,
  ReadingsPage,
  ReadingsQuery,
  SortDirection,
  SortField,
} from './readings.types';

interface Column {
  field: SortField;
  label: string;
  isNumeric: boolean;
  widthClass: string;
}

const PAGE_SIZE = 10;

const columns: Column[] = [
  { field: 'asset', label: 'Asset', isNumeric: false, widthClass: 'w-[26%]' },
  { field: 'assetType', label: 'Type', isNumeric: false, widthClass: 'w-[14%]' },
  { field: 'measuredAt', label: 'Time', isNumeric: false, widthClass: 'w-[18%]' },
  { field: 'energyKwh', label: 'Energy (kWh)', isNumeric: true, widthClass: 'w-[14%]' },
  { field: 'priceEurMwh', label: 'Price (€/MWh)', isNumeric: true, widthClass: 'w-[14%]' },
  { field: 'priceLevel', label: 'Price level', isNumeric: false, widthClass: 'w-[14%]' },
];

const timeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const energyFormat = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const priceFormat = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const readingsPage = ref<ReadingsPage | null>(null);
const isLoading = ref(false);
const hasError = ref(false);
const pageNumber = ref(0);
const sortBy = ref<SortField>('measuredAt');
const direction = ref<SortDirection>('asc');

const isFirstPage = computed((): boolean => {
  return pageNumber.value === 0;
});

const isLastPage = computed((): boolean => {
  if (readingsPage.value === null) {
    return true;
  }
  return pageNumber.value >= readingsPage.value.totalPages - 1;
});

async function loadReadings(): Promise<void> {
  const query: ReadingsQuery = {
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

function sortByColumn(field: SortField): void {
  if (sortBy.value !== field) {
    sortBy.value = field;
    direction.value = 'asc';
  } else if (direction.value === 'asc') {
    direction.value = 'desc';
  } else {
    direction.value = 'asc';
  }
  pageNumber.value = 0;
  void loadReadings();
}

function goToPreviousPage(): void {
  pageNumber.value -= 1;
  void loadReadings();
}

function goToNextPage(): void {
  pageNumber.value += 1;
  void loadReadings();
}

function ariaSort(field: SortField): 'ascending' | 'descending' | 'none' {
  if (sortBy.value !== field) {
    return 'none';
  }
  if (direction.value === 'asc') {
    return 'ascending';
  }
  return 'descending';
}

function sortIndicator(field: SortField): string {
  const sort = ariaSort(field);
  if (sort === 'ascending') {
    return '▲';
  }
  if (sort === 'descending') {
    return '▼';
  }
  return '';
}

function priceLevelBadgeClass(priceLevel: PriceLevel): string {
  if (priceLevel === 'LOW') {
    return 'bg-green-100 text-green-800';
  }
  if (priceLevel === 'MEDIUM') {
    return 'bg-amber-100 text-amber-800';
  }
  return 'bg-red-100 text-red-800';
}

onMounted(loadReadings);
</script>

<template>
  <section>
    <p
      v-if="hasError"
      role="alert"
      class="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      The readings could not be loaded. Please try again later.
    </p>

    <p v-if="readingsPage === null && isLoading" role="status" class="text-sm text-slate-600">
      Loading readings…
    </p>

    <div v-if="readingsPage !== null">
      <div class="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table
          class="w-full min-w-3xl table-fixed text-left text-sm transition-opacity"
          :class="{ 'opacity-50': isLoading }"
          :aria-busy="isLoading"
        >
          <thead class="border-b border-slate-200 bg-slate-100 text-slate-700">
            <tr>
              <th
                v-for="column in columns"
                :key="column.field"
                scope="col"
                :aria-sort="ariaSort(column.field)"
                class="p-0 font-semibold"
                :class="column.widthClass"
              >
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center gap-1 px-4 py-3 whitespace-nowrap hover:bg-slate-200"
                  :class="{ 'justify-end': column.isNumeric }"
                  @click="sortByColumn(column.field)"
                >
                  {{ column.label }}
                  <span aria-hidden="true" class="inline-block w-3 text-xs">
                    {{ sortIndicator(column.field) }}
                  </span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="reading in readingsPage.content"
              :key="reading.id"
              class="border-b border-slate-100 last:border-b-0"
            >
              <td class="px-4 py-2.5">{{ reading.asset }}</td>
              <td class="px-4 py-2.5 text-slate-600">{{ reading.assetType }}</td>
              <td class="px-4 py-2.5 whitespace-nowrap tabular-nums">
                {{ timeFormat.format(reading.measuredAt) }}
              </td>
              <td class="px-4 py-2.5 pr-8 text-right tabular-nums">
                {{ energyFormat.format(reading.energyKwh) }}
              </td>
              <td class="px-4 py-2.5 pr-8 text-right tabular-nums">
                {{ priceFormat.format(reading.priceEurMwh) }}
              </td>
              <td class="px-4 py-2.5">
                <span
                  class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="priceLevelBadgeClass(reading.priceLevel)"
                >
                  {{ reading.priceLevel }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <nav class="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        <p class="text-slate-600">
          Page {{ readingsPage.page + 1 }} of {{ readingsPage.totalPages }} ·
          {{ readingsPage.totalElements }} readings
        </p>
        <div class="flex gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="isFirstPage"
            @click="goToPreviousPage"
          >
            Previous
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="isLastPage"
            @click="goToNextPage"
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  </section>
</template>
