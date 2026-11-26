import { formatHourOfDay, formatWholeNumber } from './readings.format';
import type { WorkdayHour } from './readings.types';

/** The height of each of the two charts in pixels. Horizontal positions are percentages of the width. */
export const CHART_HEIGHT = 120;

const HOURS_PER_DAY = 24;
const KWH_PER_MWH = 1000;
const COLUMN_PERCENT = 100 / HOURS_PER_DAY;
/** The part of its column a bar fills, the rest is the gap to the next bar. */
const BAR_SHARE = 0.7;
/** Room above the bars for the label of the energy scale. */
const ENERGY_PADDING = 16;
/** Room above the highest and below the lowest price, so the line is not cut off at the edge. */
const PRICE_PADDING = 8;
/** The share of the reveal by which each bar starts later than the one before it. */
const BAR_STAGGER = 0.015;
/** The distance between two grid lines of the price chart in €/MWh. */
const GRID_STEP = 50;

export const COLUMN_WIDTH = `${COLUMN_PERCENT}%`;
export const BAR_WIDTH = `${COLUMN_PERCENT * BAR_SHARE}%`;
/** The price line is drawn one unit per hour wide and stretched to the width of the chart. */
export const PRICE_VIEW_BOX = `0 0 ${HOURS_PER_DAY} ${CHART_HEIGHT}`;

export interface WorkdayChartHour {
  hourOfDay: number;
  isHighPrice: boolean;
  columnStart: string;
  /** The horizontal middle of the column, where the price line passes through. */
  columnCentre: string;
  barStart: string;
  barTop: number;
  barHeight: number;
  priceTop: number;
  /** "18:00" */
  hourLabel: string;
  /** "162 €/MWh" */
  priceLabel: string;
  /** "3,932 kWh · 637 € per hour" */
  energyAndCostLabel: string;
}

/** A horizontal line at a round price. */
export interface PriceGridLine {
  label: string;
  top: number;
}

export interface WorkdayChart {
  hours: WorkdayChartHour[];
  /** The "d" of the SVG paths of the price line and of the fill below it, in PRICE_VIEW_BOX. */
  priceLine: string;
  priceArea: string;
  priceGridLines: PriceGridLine[];
  /** The round energy the bars are scaled to, like "4,000 kWh", and where its line is. */
  energyScaleLabel: string;
  energyScaleTop: number;
  /** The vertical position of the lowest price among the HIGH hours. */
  thresholdTop: number;
}

interface PriceScale {
  lowestPrice: number;
  highestPrice: number;
}

function findHighestEnergy(workdayProfile: WorkdayHour[]): number {
  let highestEnergy = 0;
  for (const workdayHour of workdayProfile) {
    highestEnergy = Math.max(highestEnergy, workdayHour.averageEnergyKwh);
  }
  return highestEnergy;
}

/** The next round energy above the highest one: 3,932 becomes 4,000 and 12 becomes 15. */
function roundUpEnergy(highestEnergy: number): number {
  const step = 10 ** Math.floor(Math.log10(highestEnergy)) / 2;
  return Math.ceil(highestEnergy / step) * step;
}

function findPriceScale(workdayProfile: WorkdayHour[]): PriceScale {
  const scale: PriceScale = { lowestPrice: Infinity, highestPrice: -Infinity };
  for (const workdayHour of workdayProfile) {
    scale.lowestPrice = Math.min(scale.lowestPrice, workdayHour.averagePriceEurMwh);
    scale.highestPrice = Math.max(scale.highestPrice, workdayHour.averagePriceEurMwh);
  }
  return scale;
}

function calculatePriceTop(price: number, scale: PriceScale): number {
  const position = (scale.highestPrice - price) / (scale.highestPrice - scale.lowestPrice);
  return PRICE_PADDING + position * (CHART_HEIGHT - 2 * PRICE_PADDING);
}

/** "3,932 kWh · 637 € per hour" */
function describeEnergyAndCost(workdayHour: WorkdayHour): string {
  const costEur = (workdayHour.averageEnergyKwh / KWH_PER_MWH) * workdayHour.averagePriceEurMwh;
  const energy = `${formatWholeNumber(workdayHour.averageEnergyKwh)} kWh`;
  const cost = `${formatWholeNumber(costEur)} € per hour`;
  return `${energy} · ${cost}`;
}

function buildChartHour(
  workdayHour: WorkdayHour,
  energyScale: number,
  scale: PriceScale,
): WorkdayChartHour {
  const columnStart = workdayHour.hourOfDay * COLUMN_PERCENT;
  const barHeight = (workdayHour.averageEnergyKwh / energyScale) * (CHART_HEIGHT - ENERGY_PADDING);

  return {
    hourOfDay: workdayHour.hourOfDay,
    isHighPrice: workdayHour.priceLevel === 'HIGH',
    columnStart: `${columnStart}%`,
    columnCentre: `${columnStart + COLUMN_PERCENT / 2}%`,
    barStart: `${columnStart + (COLUMN_PERCENT * (1 - BAR_SHARE)) / 2}%`,
    barTop: CHART_HEIGHT - barHeight,
    barHeight,
    priceTop: calculatePriceTop(workdayHour.averagePriceEurMwh, scale),
    hourLabel: formatHourOfDay(workdayHour.hourOfDay),
    priceLabel: `${formatWholeNumber(workdayHour.averagePriceEurMwh)} €/MWh`,
    energyAndCostLabel: describeEnergyAndCost(workdayHour),
  };
}

function roundCoordinate(coordinate: number): number {
  return Math.round(coordinate * 100) / 100;
}

/** The point of an hour in the units of PRICE_VIEW_BOX: one unit per hour, pixels downwards. */
function toPoint(hour: WorkdayChartHour): string {
  return `${hour.hourOfDay + 0.5} ${roundCoordinate(hour.priceTop)}`;
}

/**
 * The control point of a curve that leaves or reaches the given hour. It lies a sixth of the way
 * the neighbours are apart, which makes the curve pass smoothly through every hour.
 */
function toControlPoint(
  hour: WorkdayChartHour,
  neighbourBefore: WorkdayChartHour,
  neighbourAfter: WorkdayChartHour,
  direction: 1 | -1,
): string {
  const horizontal = ((neighbourAfter.hourOfDay - neighbourBefore.hourOfDay) / 6) * direction;
  const vertical = ((neighbourAfter.priceTop - neighbourBefore.priceTop) / 6) * direction;
  const left = roundCoordinate(hour.hourOfDay + 0.5 + horizontal);
  return `${left} ${roundCoordinate(hour.priceTop + vertical)}`;
}

/** A smooth curve through the price of every hour, as the "d" of an SVG path. */
function buildPriceLine(hours: WorkdayChartHour[]): string {
  const lastIndex = hours.length - 1;
  let line = `M${toPoint(hours[0]!)}`;
  for (let index = 0; index < lastIndex; index += 1) {
    const before = hours[Math.max(index - 1, 0)]!;
    const start = hours[index]!;
    const end = hours[index + 1]!;
    const after = hours[Math.min(index + 2, lastIndex)]!;
    const startControl = toControlPoint(start, before, end, 1);
    const endControl = toControlPoint(end, start, after, -1);
    line += ` C${startControl} ${endControl} ${toPoint(end)}`;
  }
  return line;
}

/** The price line closed along the bottom of the chart, the shape of the fill below the line. */
function buildPriceArea(hours: WorkdayChartHour[], priceLine: string): string {
  const lastHour = hours[hours.length - 1]!;
  return `${priceLine} L${lastHour.hourOfDay + 0.5} ${CHART_HEIGHT} L${hours[0]!.hourOfDay + 0.5} ${CHART_HEIGHT} Z`;
}

/** One line at every full GRID_STEP between the lowest and the highest price. */
function buildPriceGridLines(scale: PriceScale): PriceGridLine[] {
  const priceGridLines: PriceGridLine[] = [];
  const firstPrice = Math.ceil(scale.lowestPrice / GRID_STEP) * GRID_STEP;
  for (let price = firstPrice; price <= scale.highestPrice; price += GRID_STEP) {
    priceGridLines.push({ label: formatWholeNumber(price), top: calculatePriceTop(price, scale) });
  }
  return priceGridLines;
}

/** The HIGH hours are the most expensive ones, so the lowest price among them is the threshold. */
function findThresholdTop(hours: WorkdayChartHour[]): number {
  let thresholdTop = 0;
  for (const hour of hours) {
    if (hour.isHighPrice) {
      thresholdTop = Math.max(thresholdTop, hour.priceTop);
    }
  }
  return thresholdTop;
}

/** The positions of the energy bars and the price line of a typical workday. */
export function buildWorkdayChart(workdayProfile: WorkdayHour[]): WorkdayChart {
  const energyScale = roundUpEnergy(findHighestEnergy(workdayProfile));
  const scale = findPriceScale(workdayProfile);

  const hours: WorkdayChartHour[] = [];
  for (const workdayHour of workdayProfile) {
    hours.push(buildChartHour(workdayHour, energyScale, scale));
  }

  const priceLine = buildPriceLine(hours);

  return {
    hours,
    priceLine,
    priceArea: buildPriceArea(hours, priceLine),
    priceGridLines: buildPriceGridLines(scale),
    energyScaleLabel: `${formatWholeNumber(energyScale)} kWh`,
    energyScaleTop: ENERGY_PADDING,
    thresholdTop: findThresholdTop(hours),
  };
}

/** The hour of the given hour of the day. An asset that does not run all day has none for the rest. */
export function findChartHour(
  hours: WorkdayChartHour[],
  hourOfDay: number,
): WorkdayChartHour | null {
  for (const hour of hours) {
    if (hour.hourOfDay === hourOfDay) {
      return hour;
    }
  }
  return null;
}

function mix(start: number, target: number, progress: number): number {
  return start + (target - start) * progress;
}

function withPositions(
  hour: WorkdayChartHour,
  barHeight: number,
  priceTop: number,
): WorkdayChartHour {
  return { ...hour, barTop: CHART_HEIGHT - barHeight, barHeight, priceTop };
}

/**
 * The hours on their way from one range to another: the bars and the price line are the given
 * progress of the way from the start hours to the target hours, everything else is the target.
 * An hour that was not there before grows from the bottom.
 */
export function mixWorkdayHours(
  startHours: WorkdayChartHour[],
  targetHours: WorkdayChartHour[],
  progress: number,
): WorkdayChartHour[] {
  const mixedHours: WorkdayChartHour[] = [];
  for (const targetHour of targetHours) {
    const startHour = findChartHour(startHours, targetHour.hourOfDay);
    if (startHour === null) {
      const barHeight = mix(0, targetHour.barHeight, progress);
      mixedHours.push(withPositions(targetHour, barHeight, targetHour.priceTop));
    } else {
      const barHeight = mix(startHour.barHeight, targetHour.barHeight, progress);
      const priceTop = mix(startHour.priceTop, targetHour.priceTop, progress);
      mixedHours.push(withPositions(targetHour, barHeight, priceTop));
    }
  }
  return mixedHours;
}

/** Each bar starts to grow a little later than the one before it. */
function calculateBarProgress(index: number, progress: number): number {
  const start = index * BAR_STAGGER;
  if (progress <= start) {
    return 0;
  }
  return (progress - start) / (1 - start);
}

/**
 * The chart while it appears, drawn with the given hours: the bars grow from the bottom one
 * after the other and the price line grows from a flat line in the middle into its shape.
 * A progress of 1 is the chart at rest.
 */
export function revealWorkdayChart(
  chart: WorkdayChart,
  hours: WorkdayChartHour[],
  progress: number,
): WorkdayChart {
  const revealedHours: WorkdayChartHour[] = [];
  for (let index = 0; index < hours.length; index += 1) {
    const hour = hours[index]!;
    const barHeight = hour.barHeight * calculateBarProgress(index, progress);
    const priceTop = mix(CHART_HEIGHT / 2, hour.priceTop, progress);
    revealedHours.push(withPositions(hour, barHeight, priceTop));
  }
  const priceLine = buildPriceLine(revealedHours);

  return {
    ...chart,
    hours: revealedHours,
    priceLine,
    priceArea: buildPriceArea(revealedHours, priceLine),
  };
}

/** How far something has faded in that appears between the two given points of a progress. */
export function smoothstep(progress: number, start: number, end: number): number {
  const share = Math.min(Math.max((progress - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}
