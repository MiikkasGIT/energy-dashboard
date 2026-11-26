<script setup lang="ts">
import BaseSegmentedControl, { type SegmentedOption } from '../components/BaseSegmentedControl.vue';
import type { ReadingsRange } from './readings.types';

interface Props {
  range: ReadingsRange;
}

interface Emits {
  select: [range: ReadingsRange];
}

defineProps<Props>();
defineEmits<Emits>();

const options: SegmentedOption<ReadingsRange>[] = [
  { value: '7d', label: '7D' },
  { value: '28d', label: '28D' },
  { value: 'all', label: 'All' },
];
</script>

<template>
  <BaseSegmentedControl
    label="Time range"
    :options="options"
    :selected="range"
    @select="$emit('select', $event)"
  />
</template>
