<script setup lang="ts">
import { Clock, Euro, Zap } from '@lucide/vue';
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
}

defineProps<Props>();
</script>

<template>
  <div class="grid gap-px overflow-hidden rounded-[20px] bg-white/10 sm:grid-cols-3 sm:rounded-3xl">
    <section class="group bg-module px-[18px] py-4">
      <p class="flex items-center gap-1.5 text-[13px] text-white/60">
        <Zap
          :size="16"
          aria-hidden="true"
          class="text-white/40 transition-colors duration-150 ease-out motion-reduce:transition-none group-hover:text-brand"
        />
        Total energy
      </p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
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
      />
      <p v-else class="text-xs text-white/60">All assets</p>
    </section>
    <section class="group bg-module px-[18px] py-4">
      <p class="flex items-center gap-1.5 text-[13px] text-white/60">
        <Euro
          :size="16"
          aria-hidden="true"
          class="text-white/40 transition-colors duration-150 ease-out motion-reduce:transition-none group-hover:text-white"
        />
        Average price paid
      </p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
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
      />
      <p v-else class="text-xs text-white/60">Weighted by energy</p>
    </section>
    <section class="group bg-module px-[18px] py-4">
      <p class="flex items-center gap-1.5 text-[13px] text-white/60">
        <Clock
          :size="16"
          aria-hidden="true"
          class="text-white/40 transition-colors duration-150 ease-out motion-reduce:transition-none group-hover:text-bad"
        />
        Energy in HIGH price hours
      </p>
      <p class="mt-1 text-[28px] tracking-[-0.03em] whitespace-nowrap">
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
      />
      <p v-else class="text-xs text-white/60">Share of total energy</p>
    </section>
  </div>
</template>
