<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../components/BaseCard.vue';
import {
  belowThousandsPart,
  decimalPart,
  formatAssetType,
  formatEnergy,
  formatShare,
  formatWholeNumber,
  integerPart,
  thousandsPart,
} from './readings.format';
import type { AssetEnergyShare, AssetSortField, SortDirection } from './readings.types';

interface Column {
  label: string;
  /** null for a column that cannot be sorted. */
  field: AssetSortField | null;
  isNumeric: boolean;
  cellClass: string;
  paddingClass: string;
}

interface Props {
  /** Empty while the assets are still loading. */
  assets: AssetEnergyShare[];
  /** The dates of the selected range, empty while they are still loading. */
  period: string;
  hasError: boolean;
  /** The asset the page is filtered by, null for all assets. */
  selectedAsset: string | null;
  sortBy: AssetSortField;
  direction: SortDirection;
}

interface Emits {
  select: [asset: string];
  sort: [field: AssetSortField];
}

const props = defineProps<Props>();
defineEmits<Emits>();

const columns: Column[] = [
  {
    label: 'Asset',
    field: 'asset',
    isNumeric: false,
    cellClass: 'sm:w-[36%]',
    paddingClass: 'px-4 sm:ps-6',
  },
  {
    label: '',
    field: null,
    isNumeric: false,
    cellClass: 'hidden w-[22%] sm:table-cell',
    paddingClass: '',
  },
  {
    label: 'Consumption (MWh)',
    field: 'totalEnergyKwh',
    isNumeric: true,
    cellClass: 'sm:w-[16%]',
    paddingClass: 'px-2 sm:px-4',
  },
  {
    label: 'Share',
    field: null,
    isNumeric: true,
    cellClass: 'sm:w-[11%]',
    paddingClass: 'px-2 sm:px-4',
  },
  {
    label: 'High-price cost (€)',
    field: 'highPriceCostEur',
    isNumeric: true,
    cellClass: 'sm:w-[15%]',
    paddingClass: 'ps-2 pe-4 sm:ps-4 sm:pe-6',
  },
];

/** Columns that cannot be sorted have no aria-sort at all. */
function ariaSort(column: Column): 'ascending' | 'descending' | 'none' | undefined {
  if (column.field === null) {
    return undefined;
  }
  if (props.sortBy !== column.field) {
    return 'none';
  }
  if (props.direction === 'asc') {
    return 'ascending';
  }
  return 'descending';
}

/**
 * Numbers are aligned to the end, with the arrow before the label so the label stays above them.
 * The negative margin keeps the arrow from widening the column, which has no room on a phone.
 */
function alignmentClass(column: Column): string {
  if (column.isNumeric) {
    return 'flex-row-reverse text-end [&>svg]:-ms-4.5';
  }
  return 'text-start';
}

const largestEnergyShare = computed((): number => {
  let largestShare = 0;
  for (const asset of props.assets) {
    largestShare = Math.max(largestShare, asset.energyShare);
  }
  return largestShare;
});

/** The largest asset fills the whole column, the others are drawn relative to it. */
function barWidth(asset: AssetEnergyShare): string {
  return `${(asset.energyShare / largestEnergyShare.value) * 100}%`;
}

/** The selected asset stands out. */
function rowClass(asset: AssetEnergyShare): string {
  if (asset.asset === props.selectedAsset) {
    return 'bg-white/8';
  }
  return '';
}

/** The bars of the other assets step back, their text keeps its full contrast. */
function barCellClass(asset: AssetEnergyShare): string {
  if (props.selectedAsset === null) {
    return '';
  }
  if (asset.asset === props.selectedAsset) {
    return '';
  }
  return 'opacity-50';
}
</script>

<template>
  <BaseCard title="Consumption by asset" is-flush>
    <template #aside>
      <p v-if="period !== ''" class="text-[0.8125rem] text-white/60">{{ period }}</p>
    </template>

    <p
      v-if="hasError"
      role="alert"
      class="mx-4 mb-4 rounded-xl bg-bad/15 px-4 py-3 text-sm text-white sm:mx-6"
    >
      Data could not be loaded. Try again.
    </p>

    <div v-if="assets.length > 0" class="overflow-x-auto">
      <table class="w-full text-start sm:min-w-3xl sm:table-fixed sm:whitespace-nowrap">
        <thead class="text-xs text-white/60">
          <tr>
            <th
              v-for="column in columns"
              :key="column.label"
              scope="col"
              :aria-sort="ariaSort(column)"
              class="p-0 font-medium"
              :class="column.cellClass"
            >
              <button
                v-if="column.field !== null"
                type="button"
                class="flex w-full cursor-pointer items-center gap-1 pt-1 pb-2.5 transition-colors duration-150 ease-out hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                :class="[column.paddingClass, alignmentClass(column)]"
                @click="$emit('sort', column.field)"
              >
                {{ column.label }}
                <svg
                  v-if="sortBy === column.field"
                  aria-hidden="true"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="size-3.5 shrink-0 text-white"
                  :class="{ 'rotate-180': direction === 'desc' }"
                >
                  <path d="M7 11V3M3.5 6.5 7 3l3.5 3.5" />
                </svg>
              </button>
              <span
                v-else
                class="block pt-1 pb-2.5"
                :class="[column.paddingClass, alignmentClass(column)]"
              >
                {{ column.label }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="asset in assets"
            :key="asset.asset"
            class="relative border-t border-white/5 transition-[background-color] duration-150 ease-out hover:bg-white/4"
            :class="rowClass(asset)"
          >
            <td class="h-14 px-4 py-2 sm:ps-6">
              <!-- The button covers the whole row, so the row can be clicked and used by keyboard. -->
              <button
                type="button"
                :aria-pressed="asset.asset === selectedAsset"
                class="cursor-pointer text-start outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand"
                @click="$emit('select', asset.asset)"
              >
                {{ asset.asset }}
              </button>
              <p class="text-xs text-white/60">{{ formatAssetType(asset.assetType) }}</p>
            </td>
            <td
              class="hidden px-4 transition-opacity duration-150 ease-out sm:table-cell"
              :class="barCellClass(asset)"
            >
              <!-- Uncovered from left to right once, then it moves to its new width. -->
              <div
                class="h-1.5 rounded-full bg-brand transition-[clip-path,width] duration-300 ease-out [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]"
                :style="{ width: barWidth(asset) }"
              />
            </td>
            <td class="px-2 text-end whitespace-nowrap sm:px-4">
              {{ integerPart(formatEnergy(asset.totalEnergyKwh / 1000))
              }}<span class="text-white/60">{{
                decimalPart(formatEnergy(asset.totalEnergyKwh / 1000))
              }}</span>
            </td>
            <td class="px-2 text-end whitespace-nowrap sm:px-4">
              {{ integerPart(formatShare(asset.energyShare))
              }}<span class="text-white/60">{{ decimalPart(formatShare(asset.energyShare)) }}</span>
            </td>
            <td class="ps-2 pe-4 text-end whitespace-nowrap sm:ps-4 sm:pe-6">
              {{ thousandsPart(formatWholeNumber(asset.highPriceCostEur))
              }}<span class="text-white/60">{{
                belowThousandsPart(formatWholeNumber(asset.highPriceCostEur))
              }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </BaseCard>
</template>
