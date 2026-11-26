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
import type { AssetEnergyShare } from './readings.types';

interface Props {
  /** Empty while the assets are still loading. */
  assets: AssetEnergyShare[];
  /** The dates of the selected range, empty while they are still loading. */
  period: string;
  hasError: boolean;
  /** The asset the page is filtered by, null for all assets. */
  selectedAsset: string | null;
}

interface Emits {
  select: [asset: string];
}

const props = defineProps<Props>();
defineEmits<Emits>();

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

/** The selected asset stands out, the others step back. */
function rowClass(asset: AssetEnergyShare): string {
  if (props.selectedAsset === null) {
    return '';
  }
  if (asset.asset === props.selectedAsset) {
    return 'bg-white/8';
  }
  return 'opacity-50';
}
</script>

<template>
  <BaseCard title="Consumption by asset" is-flush>
    <template #aside>
      <p v-if="period !== ''" class="text-[13px] text-white/60">{{ period }}</p>
    </template>

    <p
      v-if="hasError"
      role="alert"
      class="mx-4 mb-4 rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad sm:mx-6"
    >
      Data could not be loaded. Try again.
    </p>

    <div v-if="assets.length > 0" class="overflow-x-auto pb-2">
      <table class="w-full text-start sm:min-w-3xl sm:table-fixed sm:whitespace-nowrap">
        <thead class="text-xs text-white/60">
          <tr>
            <th scope="col" class="px-4 pt-1 pb-2.5 text-start font-medium sm:w-[36%] sm:ps-6">
              Asset
            </th>
            <th class="hidden w-[22%] sm:table-cell" />
            <th scope="col" class="px-2 pt-1 pb-2.5 text-end font-medium sm:w-[16%] sm:px-4">
              Consumption (MWh)
            </th>
            <th scope="col" class="px-2 pt-1 pb-2.5 text-end font-medium sm:w-[11%] sm:px-4">
              Share
            </th>
            <th
              scope="col"
              class="ps-2 pe-4 pt-1 pb-2.5 text-end font-medium sm:w-[15%] sm:ps-4 sm:pe-6"
            >
              High-price cost (€)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="asset in assets"
            :key="asset.asset"
            class="relative border-t border-white/5 transition-[opacity,background-color] duration-150 ease-out motion-reduce:transition-none hover:bg-white/4"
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
            <td class="hidden px-4 sm:table-cell">
              <!-- Uncovered from left to right once, then it moves to its new width. -->
              <div
                class="h-1.5 rounded-full bg-brand transition-[clip-path,width] duration-500 ease-out [clip-path:inset(0)] motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)]"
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
