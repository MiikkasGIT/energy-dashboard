<script setup lang="ts">
import SystemIcon from '../components/SystemIcon.vue';
import KpiChange from './KpiChange.vue';
import {
  decimalPart,
  formatEnergy,
  formatPrice,
  formatShare,
  integerPart,
} from './readings.format';
import type { ReadingsSummary } from './readings.types';

interface Props {
  /** null while the summary is still loading. */
  summary: ReadingsSummary | null;
  /** null while loading and for the range "all", which has no period before it. */
  previousSummary: ReadingsSummary | null;
  /** What the figures are compared with, like "vs. prior 7 days". */
  comparison: string;
  /** Whose consumption the figures are: "All assets" or the name of the selected asset. */
  assetLabel: string;
}

defineProps<Props>();
</script>

<template>
  <div
    class="surface grid overflow-hidden rounded-[20px] min-[30rem]:grid-cols-2 min-[56.25rem]:grid-cols-4 sm:rounded-3xl"
  >
    <section class="group flex flex-col px-[18px] py-4">
      <p class="mb-auto flex items-center gap-1.5 text-[0.8125rem] text-balance text-white/60">
        <SystemIcon
          name="thunder"
          :size="16"
          aria-hidden="true"
          class="shrink-0 text-white/40 transition-colors duration-150 ease-out group-hover:text-white/70"
        />
        Consumption
      </p>
      <p class="mt-1 text-[1.75rem] leading-[1.2] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatEnergy(summary.totalEnergyMwh))
          }}<span class="text-white/60"
            >{{ decimalPart(formatEnergy(summary.totalEnergyMwh)) }} MWh</span
          >
        </template>
      </p>
      <KpiChange
        v-if="summary !== null && previousSummary !== null"
        :current="summary.totalEnergyMwh"
        :previous="previousSummary.totalEnergyMwh"
        unit="percent"
        :comparison="comparison"
      />
      <p v-else class="text-xs text-white/60">{{ assetLabel }}</p>
    </section>
    <section
      class="group flex flex-col border-t border-white/10 min-[30rem]:border-s min-[30rem]:border-t-0 px-[18px] py-4"
    >
      <p class="mb-auto flex items-center gap-1.5 text-[0.8125rem] text-balance text-white/60">
        <SystemIcon
          name="coins"
          :size="16"
          aria-hidden="true"
          class="shrink-0 text-white/40 transition-colors duration-150 ease-out group-hover:text-white/70"
        />
        Weighted avg. price
      </p>
      <p class="mt-1 text-[1.75rem] leading-[1.2] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatPrice(summary.averagePricePaidEurMwh))
          }}<span class="text-white/60"
            >{{ decimalPart(formatPrice(summary.averagePricePaidEurMwh)) }} €/MWh</span
          >
        </template>
      </p>
      <KpiChange
        v-if="summary !== null && previousSummary !== null"
        :current="summary.averagePricePaidEurMwh"
        :previous="previousSummary.averagePricePaidEurMwh"
        unit="percent"
        :comparison="comparison"
      />
      <p v-else class="text-xs text-white/60">Weighted by consumption</p>
    </section>
    <section
      class="group flex flex-col border-t border-white/10 min-[56.25rem]:border-s min-[56.25rem]:border-t-0 px-[18px] py-4"
    >
      <p class="mb-auto flex items-center gap-1.5 text-[0.8125rem] text-balance text-white/60">
        <SystemIcon
          name="clock"
          :size="16"
          aria-hidden="true"
          class="shrink-0 text-white/40 transition-colors duration-150 ease-out group-hover:text-white/70"
        />
        Consumption in high-price hours
      </p>
      <p class="mt-1 text-[1.75rem] leading-[1.2] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatShare(summary.highPriceEnergyShare))
          }}<span class="text-white/60">{{
            decimalPart(formatShare(summary.highPriceEnergyShare))
          }}</span>
        </template>
      </p>
      <KpiChange
        v-if="summary !== null && previousSummary !== null"
        :current="summary.highPriceEnergyShare"
        :previous="previousSummary.highPriceEnergyShare"
        unit="percentagePoints"
        :comparison="comparison"
      />
      <p v-else class="text-xs text-white/60">Share of total consumption</p>
    </section>
    <section
      class="group flex flex-col border-t border-white/10 min-[30rem]:border-s min-[56.25rem]:border-t-0 px-[18px] py-4"
    >
      <p class="mb-auto flex items-center gap-1.5 text-[0.8125rem] text-balance text-white/60">
        <SystemIcon
          name="receipt"
          :size="16"
          aria-hidden="true"
          class="shrink-0 text-white/40 transition-colors duration-150 ease-out group-hover:text-white/70"
        />
        Cost in high-price hours
      </p>
      <p class="mt-1 text-[1.75rem] leading-[1.2] tracking-[-0.03em] whitespace-nowrap">
        <span v-if="summary === null" class="text-white/60">–</span>
        <template v-else>
          {{ integerPart(formatShare(summary.highPriceCostShare))
          }}<span class="text-white/60">{{
            decimalPart(formatShare(summary.highPriceCostShare))
          }}</span>
        </template>
      </p>
      <KpiChange
        v-if="summary !== null && previousSummary !== null"
        :current="summary.highPriceCostShare"
        :previous="previousSummary.highPriceCostShare"
        unit="percentagePoints"
        :comparison="comparison"
      />
      <p v-else class="text-xs text-white/60">Share of energy cost</p>
    </section>
  </div>
</template>
