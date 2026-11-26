<script setup lang="ts">
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, MarkAreaComponent, TooltipComponent } from 'echarts/components';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { computed } from 'vue';
import VChart from 'vue-echarts';
import BaseCard from '../components/BaseCard.vue';
import { buildChartOption, ENERGY_COLOR, PRICE_COLOR } from './readings.chart';
import type { HourlyReading } from './readings.types';

use([BarChart, LineChart, GridComponent, MarkAreaComponent, TooltipComponent, CanvasRenderer]);

interface Props {
  hours: HourlyReading[];
}

const props = defineProps<Props>();

const chartOption = computed(() => {
  return buildChartOption(props.hours);
});
</script>

<template>
  <BaseCard title="Energy and price per hour">
    <template #aside>
      <ul class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/60">
        <li class="flex items-center gap-1.5">
          <span class="size-2 rounded-xs" :style="{ backgroundColor: ENERGY_COLOR }" />
          Energy (kWh)
        </li>
        <li class="flex items-center gap-1.5">
          <span class="h-0.5 w-3 rounded-full" :style="{ backgroundColor: PRICE_COLOR }" />
          Price (€/MWh)
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-2 rounded-xs bg-bad/15" />
          HIGH price hours
        </li>
      </ul>
    </template>

    <!-- The chart fills its parent, so the height is set here. It stays empty until the hours are loaded,
         then the chart fades in once. -->
    <div class="h-72">
      <VChart
        v-if="hours.length > 0"
        class="transition-opacity duration-250 ease-out motion-reduce:transition-none starting:opacity-0"
        :option="chartOption"
        autoresize
        role="img"
        aria-label="Bar chart of the energy used per hour with the price as a line"
      />
    </div>
  </BaseCard>
</template>
