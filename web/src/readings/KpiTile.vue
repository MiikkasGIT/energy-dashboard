<script setup lang="ts">
import { computed } from 'vue';
import SplitNumber from '../components/SplitNumber.vue';
import SystemIcon, { type SystemIconName } from '../components/SystemIcon.vue';
import KpiChange, { type KpiChangeUnit } from './KpiChange.vue';

interface Props {
  icon: SystemIconName;
  label: string;
  /** null while the figure is still loading. */
  value: number | null;
  /** The same figure of the period right before, null while loading and when there is none. */
  previousValue: number | null;
  formatValue: (value: number) => string;
  /** Shown after the value, empty when the formatted value brings its own unit. */
  unit: string;
  changeUnit: KpiChangeUnit;
  /** What the figure is compared with, like "vs. prior 7 days". */
  comparison: string;
  /** Shown under the value when there is no change to show. */
  fallbackCaption: string;
}

const props = defineProps<Props>();

const formattedValue = computed((): string | null => {
  if (props.value === null) {
    return null;
  }
  return props.formatValue(props.value);
});
</script>

<template>
  <section class="group flex flex-col px-[18px] py-4">
    <p class="mb-auto flex items-center gap-1.5 text-[0.8125rem] text-balance text-white/60">
      <SystemIcon
        :name="icon"
        :size="16"
        aria-hidden="true"
        class="shrink-0 text-white/40 transition-colors duration-150 ease-out group-hover:text-white/70"
      />
      {{ label }}
    </p>
    <p class="mt-1 text-[1.75rem] leading-[1.2] tracking-[-0.03em] whitespace-nowrap">
      <span v-if="formattedValue === null" class="text-white/60">–</span>
      <SplitNumber v-else :formatted-value="formattedValue" separator="." :unit="unit" />
    </p>
    <KpiChange
      v-if="value !== null && previousValue !== null"
      :current="value"
      :previous="previousValue"
      :unit="changeUnit"
      :comparison="comparison"
    />
    <p v-else class="text-xs text-white/60">{{ fallbackCaption }}</p>
  </section>
</template>
