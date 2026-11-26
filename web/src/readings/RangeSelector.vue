<script setup lang="ts">
import type { ReadingsRange } from './readings.types';

interface RangeOption {
  range: ReadingsRange;
  label: string;
}

interface Props {
  range: ReadingsRange;
}

interface Emits {
  select: [range: ReadingsRange];
}

defineProps<Props>();
defineEmits<Emits>();

const options: RangeOption[] = [
  { range: '7d', label: '7D' },
  { range: '28d', label: '28D' },
  { range: 'all', label: 'All' },
];
</script>

<template>
  <div role="group" aria-label="Time range" class="flex gap-1">
    <button
      v-for="option in options"
      :key="option.range"
      type="button"
      :aria-pressed="range === option.range"
      class="h-[34px] cursor-pointer rounded-xl bg-white/5 px-3.5 text-sm font-semibold text-white/60 transition-colors duration-150 ease-out motion-reduce:transition-none hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:bg-white/80 aria-pressed:text-black"
      @click="$emit('select', option.range)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
