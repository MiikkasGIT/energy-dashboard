import { formatEnergy, formatHourOfDay, formatPrice } from './readings.format';
import type { PriceLevel, WeekdayHour } from './readings.types';

export interface HeatmapCell {
  /** 0 to 23, the column of the cell. */
  hourOfDay: number;
  /** Between 0 and 1, a stronger colour means a higher value. */
  opacity: number;
  tooltip: string;
}

export interface HeatmapDay {
  label: string;
  cells: HeatmapCell[];
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MINIMUM_OPACITY = 0.1;

export const PRICE_LEVEL_OPACITY: Record<PriceLevel, number> = {
  LOW: 0.08,
  MEDIUM: 0.35,
  HIGH: 1,
};

/** Spreads the values between MINIMUM_OPACITY for the lowest and 1 for the highest. */
function scaleOpacities(values: number[]): number[] {
  let lowestValue = Infinity;
  let highestValue = -Infinity;
  for (const value of values) {
    lowestValue = Math.min(lowestValue, value);
    highestValue = Math.max(highestValue, value);
  }

  const opacities: number[] = [];
  for (const value of values) {
    const position = (value - lowestValue) / (highestValue - lowestValue);
    opacities.push(MINIMUM_OPACITY + (1 - MINIMUM_OPACITY) * position);
  }
  return opacities;
}

function buildHeatmap(
  weekdayHours: WeekdayHour[],
  opacities: number[],
  valueTexts: string[],
): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  let currentDay: HeatmapDay | null = null;

  for (let index = 0; index < weekdayHours.length; index += 1) {
    const weekdayHour = weekdayHours[index]!;
    const label = WEEKDAY_LABELS[weekdayHour.weekday - 1]!;
    if (currentDay === null || currentDay.label !== label) {
      currentDay = { label, cells: [] };
      days.push(currentDay);
    }

    currentDay.cells.push({
      hourOfDay: weekdayHour.hourOfDay,
      opacity: opacities[index]!,
      tooltip: `${label}, ${formatHourOfDay(weekdayHour.hourOfDay)} · ${valueTexts[index]!}`,
    });
  }
  return days;
}

/** One row per weekday, one cell per hour, coloured by the energy used in that hour. */
export function buildEnergyHeatmap(weekdayHours: WeekdayHour[]): HeatmapDay[] {
  const values: number[] = [];
  const texts: string[] = [];
  for (const weekdayHour of weekdayHours) {
    values.push(weekdayHour.averageEnergyKwh);
    texts.push(`${formatEnergy(weekdayHour.averageEnergyKwh)} kWh`);
  }
  return buildHeatmap(weekdayHours, scaleOpacities(values), texts);
}

/** One row per weekday, one cell per hour, coloured by the price level of that hour. */
export function buildPriceHeatmap(weekdayHours: WeekdayHour[]): HeatmapDay[] {
  const opacities: number[] = [];
  const texts: string[] = [];
  for (const weekdayHour of weekdayHours) {
    opacities.push(PRICE_LEVEL_OPACITY[weekdayHour.priceLevel]);
    texts.push(`${formatPrice(weekdayHour.averagePriceEurMwh)} €/MWh`);
  }
  return buildHeatmap(weekdayHours, opacities, texts);
}
