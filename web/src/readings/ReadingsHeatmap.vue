<script setup lang="ts">
import BaseCard from '../components/BaseCard.vue';
import { PRICE_LEVEL_OPACITY, type HeatmapDay } from './readings.heatmap';

export type HeatmapTone = 'brand' | 'bad';

interface HourLabel {
  hourOfDay: number;
  text: string;
}

interface Props {
  title: string;
  subtitle: string;
  /** Empty while the hours are still loading. */
  days: HeatmapDay[];
  tone: HeatmapTone;
}

const props = defineProps<Props>();

const hourLabels: HourLabel[] = [
  { hourOfDay: 0, text: '12 AM' },
  { hourOfDay: 6, text: '6 AM' },
  { hourOfDay: 12, text: '12 PM' },
  { hourOfDay: 18, text: '6 PM' },
  { hourOfDay: 23, text: '11 PM' },
];

function cellClass(): string {
  if (props.tone === 'brand') {
    return 'bg-brand';
  }
  return 'bg-bad';
}

/** Tooltips near the left or right edge open inwards, so the module does not cut them off. */
function tooltipClass(hourOfDay: number): string {
  if (hourOfDay < 6) {
    return 'left-0';
  }
  if (hourOfDay > 17) {
    return 'right-0';
  }
  return 'left-1/2 -translate-x-1/2';
}
</script>

<template>
  <BaseCard :title="title">
    <template #aside>
      <p class="text-[13px] text-white/60">{{ subtitle }}</p>
    </template>

    <!-- Stays empty until the hours are loaded, then the grid fades in once. -->
    <div
      v-if="days.length > 0"
      class="flex flex-col gap-0.5 transition-opacity duration-250 ease-out motion-reduce:transition-none sm:gap-[3px] starting:opacity-0"
    >
      <div v-for="day in days" :key="day.label" class="flex items-center gap-2">
        <p class="w-7 shrink-0 text-[11px] text-white/60">{{ day.label }}</p>
        <div class="grid grow grid-cols-24 gap-0.5 sm:gap-[3px]">
          <div
            v-for="cell in day.cells"
            :key="cell.hourOfDay"
            class="group relative aspect-square"
            :style="{ gridColumnStart: cell.hourOfDay + 1 }"
          >
            <div
              class="size-full rounded-[3px] sm:rounded-[5px]"
              :class="cellClass()"
              :style="{ opacity: cell.opacity }"
            />
            <p
              class="pointer-events-none absolute bottom-full z-10 mb-1.5 hidden rounded-lg bg-[#2a2a2e] px-2.5 py-1.5 text-xs whitespace-nowrap group-hover:block"
              :class="tooltipClass(cell.hourOfDay)"
            >
              {{ cell.tooltip }}
            </p>
          </div>
        </div>
      </div>

      <div class="mt-1.5 flex gap-2">
        <div class="w-7 shrink-0" />
        <div class="grid grow grid-cols-24 gap-0.5 text-[11px] text-white/60 sm:gap-[3px]">
          <p
            v-for="hourLabel in hourLabels"
            :key="hourLabel.hourOfDay"
            class="whitespace-nowrap last:justify-self-end"
            :style="{ gridColumnStart: hourLabel.hourOfDay + 1 }"
          >
            {{ hourLabel.text }}
          </p>
        </div>
      </div>

      <!-- Energy is a continuous scale, the price is coloured by its three price levels. -->
      <div
        v-if="tone === 'brand'"
        class="mt-3 flex items-center justify-end gap-2 text-[11px] text-white/60"
      >
        Low
        <span class="h-1.5 w-16 rounded-full bg-linear-to-r from-brand/10 to-brand" />
        High
      </div>
      <ul v-else class="mt-3 flex items-center justify-end gap-3 text-[11px] text-white/60">
        <li class="flex items-center gap-1.5">
          <span class="size-2 rounded-xs bg-bad" :style="{ opacity: PRICE_LEVEL_OPACITY.LOW }" />
          Low
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-2 rounded-xs bg-bad" :style="{ opacity: PRICE_LEVEL_OPACITY.MEDIUM }" />
          Medium
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-2 rounded-xs bg-bad" :style="{ opacity: PRICE_LEVEL_OPACITY.HIGH }" />
          High
        </li>
      </ul>
    </div>
  </BaseCard>
</template>
