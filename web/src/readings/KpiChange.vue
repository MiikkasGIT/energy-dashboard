<script setup lang="ts">
import { Triangle } from '@lucide/vue';
import { computed } from 'vue';
import { formatShare } from './readings.format';

interface Props {
  current: number;
  /** The same figure of the period right before. */
  previous: number;
}

const props = defineProps<Props>();

const change = computed((): number => {
  return (props.current - props.previous) / props.previous;
});

const isIncrease = computed((): boolean => {
  return change.value > 0;
});

const direction = computed((): string => {
  if (isIncrease.value) {
    return 'Up';
  }
  return 'Down';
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
    {{ formatShare(Math.abs(change)) }}
  </p>
</template>
