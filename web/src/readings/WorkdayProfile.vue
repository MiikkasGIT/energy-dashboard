<script setup lang="ts">
import { computed, ref, shallowRef, useId, watch } from 'vue';
import BaseCard from '../components/BaseCard.vue';
import type { WorkdayHour } from './readings.types';
import {
  BAR_WIDTH,
  buildWorkdayChart,
  CHART_HEIGHT,
  COLUMN_WIDTH,
  findChartHour,
  mixWorkdayHours,
  PRICE_VIEW_BOX,
  revealWorkdayChart,
  smoothstep,
  type WorkdayChart,
  type WorkdayChartHour,
} from './readings.workday';
import { useProgress } from './useProgress';

interface HourLabel {
  text: string;
  /** The left edge of the column of that hour. */
  start: string;
}

interface Props {
  /** Empty while the hours are still loading. */
  workdayProfile: WorkdayHour[];
}

const props = defineProps<Props>();

/** The fill below the price line is a gradient, which SVG can only refer to by an id. */
const gradientId = useId();
/** The same for the mask that lets the price line fade out towards the left edge. */
const edgeGradientId = useId();
const edgeMaskId = useId();

/** The width in pixels over which the price line fades out towards the left edge. */
const EDGE_WIDTH = 40;

/** From this hour on the tooltip stands left of the hour, so that it stays inside the chart. */
const TOOLTIP_FLIP_HOUR = 12;

const hourLabels: HourLabel[] = [
  { text: '0:00', start: '0%' },
  { text: '6:00', start: '25%' },
  { text: '12:00', start: '50%' },
  { text: '18:00', start: '75%' },
];

/** Runs once, when the hours have arrived and the charts appear. */
const reveal = useProgress();
/** Runs whenever another range or asset is selected. */
const rangeChange = useProgress();
/** Where the bars and the price line were when the range was changed. Empty before that. */
const startHours = shallowRef<WorkdayChartHour[]>([]);

const targetChart = computed((): WorkdayChart => {
  return buildWorkdayChart(props.workdayProfile);
});

/** The hours on their way from the range before to the given hours of the selected range. */
function moveHours(targetHours: WorkdayChartHour[]): WorkdayChartHour[] {
  if (startHours.value.length === 0) {
    return targetHours;
  }
  return mixWorkdayHours(startHours.value, targetHours, rangeChange.progress.value);
}

/**
 * The charts grow into their shape when the hours arrive. When another range is selected they
 * move on from where they are, also when the last change is still under way.
 */
watch(
  (): WorkdayHour[] => {
    return props.workdayProfile;
  },
  (workdayProfile: WorkdayHour[], previousProfile: WorkdayHour[] | undefined): void => {
    if (workdayProfile.length === 0) {
      return;
    }
    if (previousProfile === undefined || previousProfile.length === 0) {
      reveal.start();
      return;
    }
    startHours.value = moveHours(buildWorkdayChart(previousProfile).hours);
    rangeChange.start();
  },
  { immediate: true },
);

const chart = computed((): WorkdayChart => {
  const hours = moveHours(targetChart.value.hours);
  return revealWorkdayChart(targetChart.value, hours, reveal.progress.value);
});

/** The scales and grids, the fill below the line and the HIGH markers fade in one after the other. */
const scaleOpacity = computed((): number => {
  return smoothstep(reveal.progress.value, 0.15, 0.7);
});

const areaOpacity = computed((): number => {
  return smoothstep(reveal.progress.value, 0.4, 1);
});

const thresholdOpacity = computed((): number => {
  return smoothstep(reveal.progress.value, 0.5, 1);
});

const hoveredHourOfDay = ref<number | null>(null);

const hoveredHour = computed((): WorkdayChartHour | null => {
  if (hoveredHourOfDay.value === null) {
    return null;
  }
  return findChartHour(chart.value.hours, hoveredHourOfDay.value);
});

function hoverHour(hour: WorkdayChartHour): void {
  hoveredHourOfDay.value = hour.hourOfDay;
}

function clearHoveredHour(): void {
  hoveredHourOfDay.value = null;
}

/** The tooltip stands right of the hovered hour, and left of it in the second half of the day. */
function tooltipClass(hour: WorkdayChartHour): string {
  if (hour.hourOfDay >= TOOLTIP_FLIP_HOUR) {
    return '-translate-x-full -ml-3';
  }
  return 'ml-3';
}

function barClass(hour: WorkdayChartHour): string {
  if (hour.isHighPrice) {
    return 'fill-bad';
  }
  if (hour.hourOfDay === hoveredHourOfDay.value) {
    return 'fill-brand';
  }
  return 'fill-brand/90';
}

/** While an hour is hovered, the bars of all other hours step back. */
function barOpacityClass(hour: WorkdayChartHour): string {
  if (hoveredHourOfDay.value === null) {
    return '';
  }
  if (hour.hourOfDay === hoveredHourOfDay.value) {
    return '';
  }
  return 'opacity-40';
}
</script>

<template>
  <BaseCard
    title="Weekday load profile"
    subtitle="Average hourly consumption and day-ahead price, Mon–Fri"
  >
    <!-- Stays empty until the hours are loaded, then the charts fade in once. -->
    <div
      v-if="workdayProfile.length > 0"
      class="transition-opacity duration-250 ease-out motion-reduce:transition-none starting:opacity-0"
      @pointerleave="clearHoveredHour"
    >
      <p class="text-[11px] text-white/60">Consumption (kWh)</p>
      <svg
        width="100%"
        :height="CHART_HEIGHT"
        class="mt-2 block"
        role="img"
        aria-label="Average hourly consumption on weekdays"
      >
        <g :opacity="scaleOpacity">
          <line
            x1="0"
            x2="100%"
            :y1="chart.energyScaleTop"
            :y2="chart.energyScaleTop"
            class="stroke-white/8"
          />
          <text x="0" :y="chart.energyScaleTop - 5" class="fill-white/40 text-[11px] tabular-nums">
            {{ chart.energyScaleLabel }}
          </text>
        </g>
        <rect
          v-for="hour in chart.hours"
          :key="hour.hourOfDay"
          :x="hour.barStart"
          :y="hour.barTop"
          :width="BAR_WIDTH"
          :height="hour.barHeight"
          rx="3"
          :class="[barClass(hour), barOpacityClass(hour)]"
        />
        <rect
          v-for="hour in chart.hours"
          :key="hour.hourOfDay"
          :data-hour="hour.hourOfDay"
          :x="hour.columnStart"
          y="0"
          :width="COLUMN_WIDTH"
          :height="CHART_HEIGHT"
          fill="transparent"
          @pointerenter="hoverHour(hour)"
        />
      </svg>

      <p class="mt-5 text-[11px] text-white/60">Day-ahead price (€/MWh)</p>
      <div class="relative mt-2">
        <svg
          width="100%"
          :height="CHART_HEIGHT"
          class="block"
          role="img"
          aria-label="Average hourly day-ahead price on weekdays"
        >
          <defs>
            <linearGradient
              :id="edgeGradientId"
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              :x2="EDGE_WIDTH"
              y2="0"
            >
              <stop offset="0" stop-color="white" stop-opacity="0" />
              <stop offset="1" stop-color="white" />
            </linearGradient>
            <mask
              :id="edgeMaskId"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="100%"
              :height="CHART_HEIGHT"
            >
              <rect width="100%" :height="CHART_HEIGHT" :fill="`url(#${edgeGradientId})`" />
            </mask>
          </defs>
          <g :opacity="thresholdOpacity">
            <template v-for="hour in chart.hours" :key="hour.hourOfDay">
              <rect
                v-if="hour.isHighPrice"
                :x="hour.columnStart"
                y="0"
                :width="COLUMN_WIDTH"
                :height="CHART_HEIGHT"
                class="fill-bad/18"
              />
            </template>
          </g>
          <g :opacity="scaleOpacity">
            <g v-for="gridLine in chart.priceGridLines" :key="gridLine.label">
              <line x1="0" x2="100%" :y1="gridLine.top" :y2="gridLine.top" class="stroke-white/6" />
              <text x="0" :y="gridLine.top - 5" class="fill-white/40 text-[11px] tabular-nums">
                {{ gridLine.label }}
              </text>
            </g>
          </g>
          <g :opacity="thresholdOpacity">
            <line
              x1="0"
              x2="100%"
              :y1="chart.thresholdTop"
              :y2="chart.thresholdTop"
              stroke-dasharray="4 4"
              class="stroke-bad"
            />
            <text
              x="100%"
              :y="chart.thresholdTop - 5"
              text-anchor="end"
              class="fill-bad text-[11px] font-semibold"
            >
              High-price threshold
            </text>
          </g>
          <!-- The line and the fill below it fade out towards the left edge. -->
          <g :mask="`url(#${edgeMaskId})`">
            <svg
              width="100%"
              :height="CHART_HEIGHT"
              :viewBox="PRICE_VIEW_BOX"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" class="[stop-color:var(--color-brand)]" stop-opacity="0.22" />
                  <stop offset="100%" class="[stop-color:var(--color-brand)]" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path :d="chart.priceArea" :fill="`url(#${gradientId})`" :opacity="areaOpacity" />
              <path
                :d="chart.priceLine"
                fill="none"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                vector-effect="non-scaling-stroke"
                class="stroke-brand"
              />
            </svg>
          </g>
          <g v-if="hoveredHour !== null">
            <line
              :x1="hoveredHour.columnCentre"
              :x2="hoveredHour.columnCentre"
              y1="0"
              :y2="CHART_HEIGHT"
              class="stroke-white/15"
            />
            <circle
              :cx="hoveredHour.columnCentre"
              :cy="hoveredHour.priceTop"
              r="4.5"
              stroke-width="2"
              class="fill-brand stroke-module"
            />
          </g>
          <rect
            v-for="hour in chart.hours"
            :key="hour.hourOfDay"
            :data-hour="hour.hourOfDay"
            :x="hour.columnStart"
            y="0"
            :width="COLUMN_WIDTH"
            :height="CHART_HEIGHT"
            fill="transparent"
            @pointerenter="hoverHour(hour)"
          />
        </svg>
        <div
          v-if="hoveredHour !== null"
          data-tooltip
          class="pointer-events-none absolute z-10 -translate-y-1/2 rounded-xl border border-white/10 bg-module px-3 py-2 whitespace-nowrap shadow-lg shadow-black/40"
          :class="tooltipClass(hoveredHour)"
          :style="{ left: hoveredHour.columnCentre, top: `${hoveredHour.priceTop}px` }"
        >
          <p class="text-[13px] font-semibold tabular-nums">{{ hoveredHour.priceLabel }}</p>
          <p class="text-[11px] text-white/60">{{ hoveredHour.hourLabel }}</p>
          <p class="text-[11px] text-white/60 tabular-nums">{{ hoveredHour.energyAndCostLabel }}</p>
        </div>
      </div>

      <div class="relative mt-1.5 h-4 text-[11px] text-white/60" :style="{ opacity: scaleOpacity }">
        <p
          v-for="hourLabel in hourLabels"
          :key="hourLabel.text"
          class="absolute"
          :style="{ left: hourLabel.start }"
        >
          {{ hourLabel.text }}
        </p>
      </div>
    </div>
  </BaseCard>
</template>
