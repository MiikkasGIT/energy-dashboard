<script setup lang="ts">
import { Triangle } from '@lucide/vue';
import { computed } from 'vue';
import { formatPercentagePoints, formatShare } from './readings.format';

/** A share is compared in percentage points, every other figure by its relative change. */
export type KpiChangeUnit = 'percent' | 'percentagePoints';

interface Props {
  current: number;
  /** The same figure of the period right before. */
  previous: number;
  unit: KpiChangeUnit;
  /** What the figure is compared with, like "vs. prior 7 days". */
  comparison: string;
}

const props = defineProps<Props>();

const isIncrease = computed((): boolean => {
  return props.current > props.previous;
});

const direction = computed((): string => {
  if (isIncrease.value) {
    return 'Up';
  }
  return 'Down';
});

const formattedChange = computed((): string => {
  const difference = props.current - props.previous;
  if (props.unit === 'percentagePoints') {
    return formatPercentagePoints(difference);
  }
  return formatShare(Math.abs(difference / props.previous));
});

/** For every figure in the KPI row lower is better, so the colour follows the meaning. */
function toneClass(): string {
  if (isIncrease.value) {
    return 'text-bad';
  }
  return 'text-good';
}
</script>

<template>
  <p class="flex items-center gap-1 text-xs" :class="toneClass()">
    <Triangle
      :size="8"
      fill="currentColor"
      aria-hidden="true"
      :class="{ 'rotate-180': !isIncrease }"
    />
    <span class="sr-only">{{ direction }}</span>
    {{ formattedChange }}
    <span class="text-white/60">{{ comparison }}</span>
  </p>
</template>
