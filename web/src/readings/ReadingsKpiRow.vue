<script setup lang="ts">
import { computed } from 'vue';
import type { SystemIconName } from '../components/SystemIcon.vue';
import type { KpiChangeUnit } from './KpiChange.vue';
import KpiTile from './KpiTile.vue';
import { formatEnergy, formatPrice, formatShare } from './readings.format';
import type { ReadingsSummary } from './readings.types';

interface KpiDefinition {
  icon: SystemIconName;
  label: string;
  /** The figure of the summary the tile shows. */
  figure: keyof ReadingsSummary;
  formatValue: (value: number) => string;
  unit: string;
  changeUnit: KpiChangeUnit;
  fallbackCaption: string;
  /** The line towards the tile before, which is above or beside it depending on the width. */
  dividerClass: string;
}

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

const props = defineProps<Props>();

const kpiDefinitions = computed((): KpiDefinition[] => {
  return [
    {
      icon: 'thunder',
      label: 'Consumption',
      figure: 'totalEnergyMwh',
      formatValue: formatEnergy,
      unit: 'MWh',
      changeUnit: 'percent',
      fallbackCaption: props.assetLabel,
      dividerClass: '',
    },
    {
      icon: 'coins',
      label: 'Weighted avg. price',
      figure: 'averagePricePaidEurMwh',
      formatValue: formatPrice,
      unit: '€/MWh',
      changeUnit: 'percent',
      fallbackCaption: 'Weighted by consumption',
      dividerClass: 'border-t border-white/10 min-[30rem]:border-s min-[30rem]:border-t-0',
    },
    {
      icon: 'clock',
      label: 'Consumption in high-price hours',
      figure: 'highPriceEnergyShare',
      formatValue: formatShare,
      unit: '',
      changeUnit: 'percentagePoints',
      fallbackCaption: 'Share of total consumption',
      dividerClass: 'border-t border-white/10 min-[56.25rem]:border-s min-[56.25rem]:border-t-0',
    },
    {
      icon: 'receipt',
      label: 'Cost in high-price hours',
      figure: 'highPriceCostShare',
      formatValue: formatShare,
      unit: '',
      changeUnit: 'percentagePoints',
      fallbackCaption: 'Share of energy cost',
      dividerClass: 'border-t border-white/10 min-[30rem]:border-s min-[56.25rem]:border-t-0',
    },
  ];
});

function figureOf(summary: ReadingsSummary | null, figure: keyof ReadingsSummary): number | null {
  if (summary === null) {
    return null;
  }
  return summary[figure];
}
</script>

<template>
  <div
    class="surface grid overflow-hidden rounded-[20px] min-[30rem]:grid-cols-2 min-[56.25rem]:grid-cols-4 sm:rounded-3xl"
  >
    <KpiTile
      v-for="kpiDefinition in kpiDefinitions"
      :key="kpiDefinition.label"
      :icon="kpiDefinition.icon"
      :label="kpiDefinition.label"
      :value="figureOf(summary, kpiDefinition.figure)"
      :previous-value="figureOf(previousSummary, kpiDefinition.figure)"
      :format-value="kpiDefinition.formatValue"
      :unit="kpiDefinition.unit"
      :change-unit="kpiDefinition.changeUnit"
      :comparison="comparison"
      :fallback-caption="kpiDefinition.fallbackCaption"
      :class="kpiDefinition.dividerClass"
    />
  </div>
</template>
