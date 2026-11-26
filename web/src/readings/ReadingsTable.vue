<script setup lang="ts">
import { computed } from 'vue';
import BaseBadge, { type BadgeTone } from '../components/BaseBadge.vue';
import BaseButton from '../components/BaseButton.vue';
import BaseCard from '../components/BaseCard.vue';
import AssetTypeIcon from './AssetTypeIcon.vue';
import {
  decimalPart,
  formatAssetType,
  formatCount,
  formatEnergy,
  formatPrice,
  formatTime,
  integerPart,
} from './readings.format';
import type { PriceLevel, ReadingsPage, SortDirection, SortField } from './readings.types';

interface Column {
  field: SortField;
  label: string;
  isNumeric: boolean;
  widthClass: string;
}

interface Props {
  /** null until the first page has arrived. */
  readingsPage: ReadingsPage | null;
  sortBy: SortField;
  direction: SortDirection;
  isLoading: boolean;
  hasError: boolean;
}

interface Emits {
  sort: [field: SortField];
  previousPage: [];
  nextPage: [];
}

const props = defineProps<Props>();
defineEmits<Emits>();

const columns: Column[] = [
  { field: 'asset', label: 'Asset', isNumeric: false, widthClass: 'w-[26%]' },
  { field: 'assetType', label: 'Type', isNumeric: false, widthClass: 'w-[14%]' },
  { field: 'measuredAt', label: 'Time', isNumeric: false, widthClass: 'w-[18%]' },
  { field: 'energyKwh', label: 'Energy (kWh)', isNumeric: true, widthClass: 'w-[14%]' },
  { field: 'priceEurMwh', label: 'Price (€/MWh)', isNumeric: true, widthClass: 'w-[14%]' },
  { field: 'priceLevel', label: 'Price level', isNumeric: false, widthClass: 'w-[14%]' },
];

const totalReadings = computed((): string => {
  if (props.readingsPage === null) {
    return '';
  }
  return formatCount(props.readingsPage.totalElements);
});

const isFirstPage = computed((): boolean => {
  if (props.readingsPage === null) {
    return true;
  }
  return props.readingsPage.page === 0;
});

const isLastPage = computed((): boolean => {
  if (props.readingsPage === null) {
    return true;
  }
  return props.readingsPage.page >= props.readingsPage.totalPages - 1;
});

function ariaSort(field: SortField): 'ascending' | 'descending' | 'none' {
  if (props.sortBy !== field) {
    return 'none';
  }
  if (props.direction === 'asc') {
    return 'ascending';
  }
  return 'descending';
}

function priceLevelTone(priceLevel: PriceLevel): BadgeTone {
  if (priceLevel === 'LOW') {
    return 'good';
  }
  if (priceLevel === 'MEDIUM') {
    return 'neutral';
  }
  return 'bad';
}
</script>

<template>
  <BaseCard title="Readings" is-flush>
    <p
      v-if="hasError"
      role="alert"
      class="mx-4 mb-4 rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad sm:mx-6"
    >
      The readings could not be loaded. Please try again later.
    </p>

    <p
      v-if="readingsPage === null && isLoading"
      role="status"
      class="px-4 pb-4 text-white/60 sm:px-6 sm:pb-6"
    >
      Loading readings…
    </p>

    <div v-if="readingsPage !== null" class="overflow-x-auto">
      <table
        class="w-full min-w-5xl table-fixed text-start whitespace-nowrap transition-opacity duration-150 ease-out motion-reduce:transition-none"
        :class="{ 'opacity-50': isLoading }"
        :aria-busy="isLoading"
      >
        <thead class="text-xs text-white/60">
          <tr>
            <th
              v-for="column in columns"
              :key="column.field"
              scope="col"
              :aria-sort="ariaSort(column.field)"
              class="p-0 font-medium sm:first:ps-2 sm:last:pe-2"
              :class="column.widthClass"
            >
              <button
                type="button"
                class="flex w-full cursor-pointer items-center gap-1 px-4 pt-1 pb-2.5 whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                :class="{ 'justify-end': column.isNumeric }"
                @click="$emit('sort', column.field)"
              >
                {{ column.label }}
                <span class="size-3.5 text-white">
                  <svg
                    v-if="sortBy === column.field"
                    aria-hidden="true"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    :class="{ 'rotate-180': direction === 'desc' }"
                  >
                    <path d="M7 11V3M3.5 6.5 7 3l3.5 3.5" />
                  </svg>
                </span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="reading in readingsPage.content"
            :key="reading.id"
            class="border-t border-white/5 hover:bg-white/[0.03]"
          >
            <td class="h-14 ps-4 pe-4 sm:ps-6">
              <div class="flex items-center gap-3">
                <AssetTypeIcon :asset-type="reading.assetType" :price-level="reading.priceLevel" />
                {{ reading.asset }}
              </div>
            </td>
            <td class="px-4 text-white/60">{{ formatAssetType(reading.assetType) }}</td>
            <td class="px-4 text-white/60">{{ formatTime(reading.measuredAt) }}</td>
            <td class="ps-4 pe-8.5 text-end">
              {{ integerPart(formatEnergy(reading.energyKwh))
              }}<span class="text-white/60">{{
                decimalPart(formatEnergy(reading.energyKwh))
              }}</span>
            </td>
            <td class="ps-4 pe-8.5 text-end">
              {{ integerPart(formatPrice(reading.priceEurMwh))
              }}<span class="text-white/60">{{
                decimalPart(formatPrice(reading.priceEurMwh))
              }}</span>
            </td>
            <td class="ps-4 pe-4 sm:pe-6">
              <BaseBadge :tone="priceLevelTone(reading.priceLevel)">
                {{ reading.priceLevel }}
              </BaseBadge>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template v-if="readingsPage !== null" #footer>
      <nav
        class="flex flex-wrap items-center justify-between gap-3 text-[13px]"
        aria-label="Pagination"
      >
        <p class="text-white/60">
          Page {{ readingsPage.page + 1 }} of {{ readingsPage.totalPages }} ·
          {{ totalReadings }} readings
        </p>
        <div class="flex gap-2">
          <BaseButton :disabled="isFirstPage" @click="$emit('previousPage')">Previous</BaseButton>
          <BaseButton :disabled="isLastPage" @click="$emit('nextPage')">Next</BaseButton>
        </div>
      </nav>
    </template>
  </BaseCard>
</template>
