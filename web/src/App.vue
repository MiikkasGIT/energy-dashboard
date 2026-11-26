<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AssetFilterSelect from './readings/AssetFilterSelect.vue';
import EnergyByAsset from './readings/EnergyByAsset.vue';
import RangeSelector from './readings/RangeSelector.vue';
import ReadingsKpiRow from './readings/ReadingsKpiRow.vue';
import ReadingsTable from './readings/ReadingsTable.vue';
import WorkdayProfile from './readings/WorkdayProfile.vue';
import { formatDateRange } from './readings/readings.format';
import type {
  AssetFilter,
  ReadingsRange,
  ReadingsSummary,
  WorkdayHour,
} from './readings/readings.types';
import { useEnergyByAsset } from './readings/useEnergyByAsset';
import { useHourlyReadings } from './readings/useHourlyReadings';
import { useReadingsTable } from './readings/useReadingsTable';

const range = ref<ReadingsRange>('7d');
/** Drives the KPIs, the load profile and the table. "Consumption by asset" always shows all assets. */
const selectedAsset = ref<AssetFilter>(null);

const {
  hourlyReadings,
  hasError: hasHourlyError,
  loadHourlyReadings,
} = useHourlyReadings(range, selectedAsset);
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
} = useReadingsTable(range, selectedAsset);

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

/** The range "all" has no period before it and shows no comparison. */
const comparison = computed((): string => {
  if (range.value === '28d') {
    return 'vs. prior 28 days';
  }
  return 'vs. prior 7 days';
});

/** The dates of the loaded range, empty while it is still loading. */
const period = computed((): string => {
  if (hourlyReadings.value === null) {
    return '';
  }
  return formatDateRange(hourlyReadings.value.period.start, hourlyReadings.value.period.end);
});

const workdayProfile = computed((): WorkdayHour[] => {
  if (hourlyReadings.value === null) {
    return [];
  }
  return hourlyReadings.value.workdayProfile;
});

const assetLabel = computed((): string => {
  if (selectedAsset.value === null) {
    return 'All assets';
  }
  return selectedAsset.value;
});

/** The options of the asset filter, in the order of "Consumption by asset". */
const assetNames = computed((): string[] => {
  const names: string[] = [];
  for (const assetShare of assets.value) {
    names.push(assetShare.asset);
  }
  return names;
});

/** Everything that follows the asset filter. The table goes back to its first page. */
function loadFilteredData(): void {
  void loadHourlyReadings();
  void loadFirstPage();
}

function loadEverything(): void {
  loadFilteredData();
  void loadEnergyByAsset();
}

/** Clicking the selected asset again clears the filter. */
function toggleAsset(asset: string): void {
  if (selectedAsset.value === asset) {
    selectedAsset.value = null;
  } else {
    selectedAsset.value = asset;
  }
  loadFilteredData();
}

function selectAsset(asset: AssetFilter): void {
  selectedAsset.value = asset;
  loadFilteredData();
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
        <h1 class="text-[32px] font-medium tracking-[-0.04em]">Energy dashboard</h1>
        <p v-if="period === ''" class="text-white/60">Energy consumption and day-ahead prices</p>
        <p v-else class="text-white/60">Energy consumption and day-ahead prices · {{ period }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-1">
        <AssetFilterSelect
          :asset-names="assetNames"
          :selected-asset="selectedAsset"
          @select="selectAsset"
        />
        <RangeSelector :range="range" @select="selectRange" />
      </div>
    </header>

    <p v-if="hasHourlyError" role="alert" class="rounded-xl bg-bad/15 px-4 py-3 text-sm text-bad">
      Data could not be loaded. Try again.
    </p>

    <ReadingsKpiRow
      :summary="summary"
      :previous-summary="previousSummary"
      :comparison="comparison"
      :asset-label="assetLabel"
    />
    <WorkdayProfile :workday-profile="workdayProfile" />
    <EnergyByAsset
      :assets="assets"
      :period="period"
      :has-error="hasAssetsError"
      :selected-asset="selectedAsset"
      @select="toggleAsset"
    />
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
