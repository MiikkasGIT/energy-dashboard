import type { EChartsOption } from 'echarts';
import { formatDay, formatDayAndHour, formatEnergy, formatPrice } from './readings.format';
import type { HourlyReading } from './readings.types';

export const ENERGY_COLOR = '#3b82f7';
export const PRICE_COLOR = 'rgba(255, 255, 255, 0.6)';
const HIGH_PRICE_BAND_COLOR = 'rgba(255, 69, 58, 0.15)';

const AXIS_TEXT_COLOR = 'rgba(255, 255, 255, 0.6)';
const GRID_LINE_COLOR = 'rgba(255, 255, 255, 0.05)';
const FONT_FAMILY = 'Geist Variable, ui-sans-serif, system-ui, sans-serif';

export interface HourRange {
  firstIndex: number;
  lastIndex: number;
}

/** Finds each run of neighbouring HIGH price hours, so one background band covers the whole run. */
export function findHighPriceRanges(hours: HourlyReading[]): HourRange[] {
  const ranges: HourRange[] = [];
  let currentRange: HourRange | null = null;

  for (let index = 0; index < hours.length; index += 1) {
    if (hours[index]!.priceLevel === 'HIGH') {
      if (currentRange === null) {
        currentRange = { firstIndex: index, lastIndex: index };
        ranges.push(currentRange);
      } else {
        currentRange.lastIndex = index;
      }
    } else {
      currentRange = null;
    }
  }
  return ranges;
}

export function buildChartOption(hours: HourlyReading[]): EChartsOption {
  const hourLabels: string[] = [];
  const energyValues: number[] = [];
  const priceValues: number[] = [];
  for (const hour of hours) {
    hourLabels.push(formatDayAndHour(hour.hour));
    energyValues.push(hour.totalEnergyKwh);
    priceValues.push(hour.priceEurMwh);
  }

  // A band goes from the first to the last hour of a run, given as positions on the x axis.
  const highPriceBands: [{ xAxis: number }, { xAxis: number }][] = [];
  for (const range of findHighPriceRanges(hours)) {
    highPriceBands.push([{ xAxis: range.firstIndex }, { xAxis: range.lastIndex }]);
  }

  function isFirstHourOfDay(index: number): boolean {
    return hours[index]!.hour.getHours() === 0;
  }

  // The day label sits under the middle of its day.
  function isNoon(index: number): boolean {
    return hours[index]!.hour.getHours() === 12;
  }

  return {
    animation: false,
    textStyle: { fontFamily: FONT_FAMILY },
    grid: {
      top: 8,
      right: 0,
      bottom: 0,
      left: 0,
      outerBoundsMode: 'same',
      outerBoundsContain: 'all',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255, 255, 255, 0.05)' } },
      backgroundColor: '#2a2a2e',
      borderWidth: 0,
      padding: [8, 12],
      extraCssText: 'box-shadow: none; border-radius: 12px;',
      textStyle: { color: '#ffffff', fontSize: 12, fontFamily: FONT_FAMILY },
    },
    xAxis: {
      type: 'category',
      data: hourLabels,
      axisLine: { lineStyle: { color: GRID_LINE_COLOR } },
      // The bands snap to the ticks, so there is one (hidden) tick per hour.
      axisTick: { show: false, interval: 0 },
      axisLabel: {
        interval: isNoon,
        formatter: (label: string, index: number): string => formatDay(hours[index]!.hour),
        hideOverlap: true,
        color: AXIS_TEXT_COLOR,
        fontSize: 11,
        margin: 12,
      },
      splitLine: {
        show: true,
        interval: isFirstHourOfDay,
        lineStyle: { color: GRID_LINE_COLOR },
      },
    },
    yAxis: [
      {
        type: 'value',
        name: 'kWh',
        nameTextStyle: { color: AXIS_TEXT_COLOR, fontSize: 11, align: 'right' },
        axisLabel: { color: AXIS_TEXT_COLOR, fontSize: 11, margin: 12 },
        splitLine: { lineStyle: { color: GRID_LINE_COLOR } },
      },
      {
        type: 'value',
        name: '€/MWh',
        alignTicks: true,
        nameTextStyle: { color: AXIS_TEXT_COLOR, fontSize: 11, align: 'left' },
        axisLabel: { color: AXIS_TEXT_COLOR, fontSize: 11, margin: 12 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: 'Energy',
        type: 'bar',
        data: energyValues,
        itemStyle: { color: ENERGY_COLOR, borderRadius: [1, 1, 0, 0] },
        emphasis: { disabled: true },
        barCategoryGap: '30%',
        tooltip: {
          valueFormatter: (value): string => `${formatEnergy(Number(value))} kWh`,
        },
        markArea: {
          silent: true,
          itemStyle: { color: HIGH_PRICE_BAND_COLOR },
          data: highPriceBands,
        },
      },
      {
        name: 'Price',
        type: 'line',
        yAxisIndex: 1,
        data: priceValues,
        showSymbol: false,
        lineStyle: { color: PRICE_COLOR, width: 1, join: 'round' },
        emphasis: { disabled: true },
        itemStyle: { color: PRICE_COLOR },
        tooltip: {
          valueFormatter: (value): string => `${formatPrice(Number(value))} €/MWh`,
        },
      },
    ],
  };
}
