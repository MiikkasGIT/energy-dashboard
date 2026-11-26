<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../components/BaseCard.vue';
import AssetTypeIcon from './AssetTypeIcon.vue';
import {
  decimalPart,
  formatAssetType,
  formatEnergy,
  formatShare,
  integerPart,
} from './readings.format';
import type { AssetEnergyShare } from './readings.types';

interface Props {
  /** Empty while the assets are still loading. */
  assets: AssetEnergyShare[];
  /** The dates of the selected range, empty while they are still loading. */
  period: string;
  hasError: boolean;
}

const props = defineProps<Props>();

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
</script>

<template>
  <BaseCard title="Energy by asset" is-flush>
    <template #aside>
      <p v-if="period !== ''" class="text-[13px] text-white/60">{{ period }}, all hours</p>
    </template>

    <p
      v-if="hasError"
      role="alert"
      class="mx-4 mb-4 rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad sm:mx-6"
    >
      The energy by asset could not be loaded. Please try again later.
    </p>

    <div v-if="assets.length > 0" class="overflow-x-auto pb-2">
      <table class="w-full min-w-3xl table-fixed text-start whitespace-nowrap">
        <thead class="text-xs text-white/60">
          <tr>
            <th scope="col" class="w-[36%] px-4 pt-1 pb-2.5 text-start font-medium sm:ps-6">
              Asset
            </th>
            <th class="w-[22%]" />
            <th scope="col" class="w-[16%] px-4 pt-1 pb-2.5 text-end font-medium">Energy (kWh)</th>
            <th scope="col" class="w-[11%] px-4 pt-1 pb-2.5 text-end font-medium">Share</th>
            <th scope="col" class="w-[15%] px-4 pt-1 pb-2.5 text-end font-medium sm:pe-6">
              In HIGH hours
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="asset in assets" :key="asset.asset" class="border-t border-white/5">
            <td class="h-14 px-4 sm:ps-6">
              <div class="flex items-center gap-3">
                <AssetTypeIcon :asset-type="asset.assetType" />
                <div>
                  <p>{{ asset.asset }}</p>
                  <p class="text-xs text-white/60">{{ formatAssetType(asset.assetType) }}</p>
                </div>
              </div>
            </td>
            <td class="px-4">
              <div class="h-1.5 rounded-full bg-brand" :style="{ width: barWidth(asset) }" />
            </td>
            <td class="px-4 text-end">
              {{ integerPart(formatEnergy(asset.totalEnergyKwh))
              }}<span class="text-white/60">{{
                decimalPart(formatEnergy(asset.totalEnergyKwh))
              }}</span>
            </td>
            <td class="px-4 text-end">
              {{ integerPart(formatShare(asset.energyShare))
              }}<span class="text-white/60">{{ decimalPart(formatShare(asset.energyShare)) }}</span>
            </td>
            <td class="px-4 text-end sm:pe-6">
              {{ integerPart(formatShare(asset.highPriceEnergyShare))
              }}<span class="text-white/60">{{
                decimalPart(formatShare(asset.highPriceEnergyShare))
              }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </BaseCard>
</template>
