<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import EnergyByAsset from './readings/EnergyByAsset.vue';
import RangeSelector from './readings/RangeSelector.vue';
import ReadingsHeatmap from './readings/ReadingsHeatmap.vue';
import ReadingsKpiRow from './readings/ReadingsKpiRow.vue';
import ReadingsTable from './readings/ReadingsTable.vue';
import {
  buildEnergyHeatmap,
  buildPriceHeatmap,
  type HeatmapDay,
} from './readings/readings.heatmap';
import { formatDateRange } from './readings/readings.format';
import type { ReadingsRange, ReadingsSummary } from './readings/readings.types';
import { useEnergyByAsset } from './readings/useEnergyByAsset';
import { useHourlyReadings } from './readings/useHourlyReadings';
import { useReadingsTable } from './readings/useReadingsTable';

const range = ref<ReadingsRange>('7d');

const { hourlyReadings, hasError: hasHourlyError, loadHourlyReadings } = useHourlyReadings(range);
const { assets, hasError: hasAssetsError, loadEnergyByAsset } = useEnergyByAsset(range);
const {
  readingsPage,
  isLoading,
  hasError: hasTableError,
  sortBy,
  direction,
  loadFirstPage,
  sortByColumn,
  goToPreviousPage,
  goToNextPage,
} = useReadingsTable(range);

const summary = computed((): ReadingsSummary | null => {
  if (hourlyReadings.value === null) {
    return null;
  }
  return hourlyReadings.value.summary;
});

const previousSummary = computed((): ReadingsSummary | null => {
  if (hourlyReadings.value === null) {
    return null;
  }
  return hourlyReadings.value.previousSummary;
});

/** The dates of the loaded range, empty while it is still loading. */
const period = computed((): string => {
  if (hourlyReadings.value === null) {
    return '';
  }
  return formatDateRange(hourlyReadings.value.period.start, hourlyReadings.value.period.end);
});

const energyHeatmap = computed((): HeatmapDay[] => {
  if (hourlyReadings.value === null) {
    return [];
  }
  return buildEnergyHeatmap(hourlyReadings.value.weekdayHours);
});

const priceHeatmap = computed((): HeatmapDay[] => {
  if (hourlyReadings.value === null) {
    return [];
  }
  return buildPriceHeatmap(hourlyReadings.value.weekdayHours);
});

// One week shows every hour as it was, longer ranges show the average of each weekday and hour.
const energyHeatmapSubtitle = computed((): string => {
  if (range.value === '7d') {
    return 'Total kWh per hour';
  }
  return 'Average kWh per hour';
});

const priceHeatmapSubtitle = computed((): string => {
  if (range.value === '7d') {
    return 'Day-ahead price per hour';
  }
  return 'Average day-ahead price per hour';
});

function loadEverything(): void {
  void loadHourlyReadings();
  void loadEnergyByAsset();
  void loadFirstPage();
}

function selectRange(newRange: ReadingsRange): void {
  range.value = newRange;
  loadEverything();
}

onMounted(loadEverything);
</script>

<template>
  <main class="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 py-8 sm:py-12">
    <header class="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div>
        <h1 class="text-[32px] font-medium tracking-[-0.04em]">
          Energy <span class="font-serif text-[1.03em] italic">Readings</span>
        </h1>
        <p v-if="period === ''" class="text-white/60">Energy dashboard · synthetic data</p>
        <p v-else class="text-white/60">Energy dashboard · {{ period }} · synthetic data</p>
      </div>
      <RangeSelector :range="range" @select="selectRange" />
    </header>

    <p v-if="hasHourlyError" role="alert" class="rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad">
      The summary and the heatmaps could not be loaded. Please try again later.
    </p>

    <ReadingsKpiRow :summary="summary" :previous-summary="previousSummary" />
    <div class="grid gap-4 lg:grid-cols-2">
      <ReadingsHeatmap
        title="When the plant uses power"
        :subtitle="energyHeatmapSubtitle"
        :days="energyHeatmap"
        tone="brand"
      />
      <ReadingsHeatmap
        title="When power is expensive"
        :subtitle="priceHeatmapSubtitle"
        :days="priceHeatmap"
        tone="bad"
      />
    </div>
    <EnergyByAsset :assets="assets" :period="period" :has-error="hasAssetsError" />
    <ReadingsTable
      :readings-page="readingsPage"
      :sort-by="sortBy"
      :direction="direction"
      :is-loading="isLoading"
      :has-error="hasTableError"
      @sort="sortByColumn"
      @previous-page="goToPreviousPage"
      @next-page="goToNextPage"
    />
  </main>
</template>
