<script setup lang="ts">
import { formatEnergy, formatPrice, formatShare } from './readings.format';
import type { ReadingsSummary } from './readings.types';

interface Props {
  /** null while the summary is still loading. */
  summary: ReadingsSummary | null;
}

defineProps<Props>();

function integerPart(formattedValue: string): string {
  return formattedValue.slice(0, formattedValue.indexOf('.'));
}

function decimalPart(formattedValue: string): string {
  return formattedValue.slice(formattedValue.indexOf('.'));
}
</script>

<template>
  <div class="grid gap-px overflow-hidden rounded-[20px] bg-white/10 sm:grid-cols-3 sm:rounded-3xl">
    <section class="bg-module px-[18px] py-4">
      <p class="text-[13px] text-white/60">Total energy</p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatEnergy(summary.totalEnergyMwh))
          }}<span class="text-white/60"
            >{{ decimalPart(formatEnergy(summary.totalEnergyMwh)) }} MWh</span
          >
        </template>
      </p>
      <p class="text-xs text-white/60">All assets, 7 days</p>
    </section>
    <section class="bg-module px-[18px] py-4">
      <p class="text-[13px] text-white/60">Average price paid</p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatPrice(summary.averagePricePaidEurMwh))
          }}<span class="text-white/60"
            >{{ decimalPart(formatPrice(summary.averagePricePaidEurMwh)) }} €/MWh</span
          >
        </template>
      </p>
      <p class="text-xs text-white/60">Weighted by energy</p>
    </section>
    <section class="bg-module px-[18px] py-4">
      <p class="text-[13px] text-white/60">Energy in HIGH price hours</p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatShare(summary.highPriceEnergyShare))
          }}<span class="text-white/60">{{
            decimalPart(formatShare(summary.highPriceEnergyShare))
          }}</span>
        </template>
      </p>
      <p class="text-xs text-white/60">Share of total energy</p>
    </section>
  </div>
</template>
