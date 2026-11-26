<script setup lang="ts">
import { computed, onMounted } from 'vue';
import ReadingsChart from './readings/ReadingsChart.vue';
import ReadingsKpiRow from './readings/ReadingsKpiRow.vue';
import ReadingsTable from './readings/ReadingsTable.vue';
import type { HourlyReading, ReadingsSummary } from './readings/readings.types';
import { useHourlyReadings } from './readings/useHourlyReadings';
import { useReadingsTable } from './readings/useReadingsTable';

const { hourlyReadings, hasError: hasHourlyError, loadHourlyReadings } = useHourlyReadings();
const {
  readingsPage,
  isLoading,
  hasError: hasTableError,
  sortBy,
  direction,
  loadReadings,
  sortByColumn,
  goToPreviousPage,
  goToNextPage,
} = useReadingsTable();

const summary = computed((): ReadingsSummary | null => {
  if (hourlyReadings.value === null) {
    return null;
  }
  return hourlyReadings.value.summary;
});

const hours = computed((): HourlyReading[] => {
  if (hourlyReadings.value === null) {
    return [];
  }
  return hourlyReadings.value.hours;
});

onMounted((): void => {
  void loadHourlyReadings();
  void loadReadings();
});
</script>

<template>
  <main class="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 py-8 sm:py-12">
    <header class="mb-4">
      <h1 class="text-[32px] font-medium tracking-[-0.04em]">
        Energy <span class="font-serif text-[1.03em] italic">Readings</span>
      </h1>
      <p class="text-white/60">Energy dashboard · 16–22 Nov 2026 · synthetic data</p>
    </header>

    <p v-if="hasHourlyError" role="alert" class="rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad">
      The summary and the chart could not be loaded. Please try again later.
    </p>

    <ReadingsKpiRow :summary="summary" />
    <ReadingsChart :hours="hours" />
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
