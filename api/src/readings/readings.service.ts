import type { ReadingsRepository } from './readings.repository';
import type {
  AssetEnergy,
  AssetEnergyShare,
  HourlyReading,
  HourlyReadings,
  ReadingsPage,
  ReadingsQuery,
  ReadingsRange,
  ReadingsSummary,
  TimeWindow,
  WeekdayHour,
} from './readings.schemas';

const KWH_PER_MWH = 1000;
const HOURS_PER_DAY = 24;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

// Weekdays and hours of the day are counted in the local time of the plant, not of the server.
const PLANT_TIME_ZONE = 'Europe/Berlin';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const plantTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: PLANT_TIME_ZONE,
  weekday: 'short',
  hour: '2-digit',
  hourCycle: 'h23',
});

interface WeekdayHourTotals {
  weekday: number;
  hourOfDay: number;
  hourCount: number;
  totalEnergyKwh: number;
  totalPriceEurMwh: number;
  lowPriceHourCount: number;
  highPriceHourCount: number;
}

function daysOfRange(range: Exclude<ReadingsRange, 'all'>): number {
  if (range === '7d') {
    return 7;
  }
  return 28;
}

/** The window of the given number of days that ends with the given hour. */
function windowEndingAt(end: Date, days: number): TimeWindow {
  const hoursBeforeEnd = days * HOURS_PER_DAY - 1;
  return { start: new Date(end.getTime() - hoursBeforeEnd * MILLISECONDS_PER_HOUR), end };
}

/**
 * The window of a range ends with the latest hour in the data, not with the current time,
 * because the data is a fixed file.
 */
export function calculateWindow(range: ReadingsRange, dataPeriod: TimeWindow): TimeWindow {
  if (range === 'all') {
    return dataPeriod;
  }
  return windowEndingAt(dataPeriod.end, daysOfRange(range));
}

/** The window of the same length right before the given one. There is none for the range "all". */
export function calculatePreviousWindow(
  range: ReadingsRange,
  window: TimeWindow,
): TimeWindow | null {
  if (range === 'all') {
    return null;
  }
  const previousEnd = new Date(window.start.getTime() - MILLISECONDS_PER_HOUR);
  return windowEndingAt(previousEnd, daysOfRange(range));
}

async function getWindow(
  repository: ReadingsRepository,
  range: ReadingsRange,
): Promise<TimeWindow> {
  const dataPeriod = await repository.findDataPeriod();
  return calculateWindow(range, dataPeriod);
}

export async function getReadingsPage(
  repository: ReadingsRepository,
  query: ReadingsQuery,
): Promise<ReadingsPage> {
  const window = await getWindow(repository, query.range);
  const content = await repository.findPage(query, window);
  const totalElements = await repository.count(window);
  const totalPages = Math.ceil(totalElements / query.size);

  return {
    content,
    totalElements,
    totalPages,
    page: query.page,
    size: query.size,
  };
}

export function summarizeHours(hours: HourlyReading[]): ReadingsSummary {
  let totalEnergyKwh = 0;
  let highPriceEnergyKwh = 0;
  let totalCostEur = 0;

  for (const hour of hours) {
    totalEnergyKwh += hour.totalEnergyKwh;
    totalCostEur += (hour.totalEnergyKwh / KWH_PER_MWH) * hour.priceEurMwh;
    if (hour.priceLevel === 'HIGH') {
      highPriceEnergyKwh += hour.totalEnergyKwh;
    }
  }

  const totalEnergyMwh = totalEnergyKwh / KWH_PER_MWH;

  return {
    totalEnergyMwh,
    averagePricePaidEurMwh: totalCostEur / totalEnergyMwh,
    highPriceEnergyShare: highPriceEnergyKwh / totalEnergyKwh,
  };
}

function createWeekdayHourTotals(time: Date): WeekdayHourTotals {
  const totals: WeekdayHourTotals = {
    weekday: 0,
    hourOfDay: 0,
    hourCount: 0,
    totalEnergyKwh: 0,
    totalPriceEurMwh: 0,
    lowPriceHourCount: 0,
    highPriceHourCount: 0,
  };
  for (const part of plantTimeFormat.formatToParts(time)) {
    if (part.type === 'weekday') {
      totals.weekday = WEEKDAYS.indexOf(part.value) + 1;
    }
    if (part.type === 'hour') {
      totals.hourOfDay = Number(part.value);
    }
  }
  return totals;
}

/** The price level that more than half of the added hours had, MEDIUM when there is no such level. */
function mostFrequentPriceLevel(totals: WeekdayHourTotals): WeekdayHour['priceLevel'] {
  if (totals.highPriceHourCount * 2 > totals.hourCount) {
    return 'HIGH';
  }
  if (totals.lowPriceHourCount * 2 > totals.hourCount) {
    return 'LOW';
  }
  return 'MEDIUM';
}

function addHourToTotals(totals: WeekdayHourTotals, hour: HourlyReading): void {
  totals.hourCount += 1;
  totals.totalEnergyKwh += hour.totalEnergyKwh;
  totals.totalPriceEurMwh += hour.priceEurMwh;
  if (hour.priceLevel === 'LOW') {
    totals.lowPriceHourCount += 1;
  }
  if (hour.priceLevel === 'HIGH') {
    totals.highPriceHourCount += 1;
  }
}

/**
 * Averages the hours that fall on the same weekday and hour of the day, Monday 0:00 first.
 * For one week every average is simply the value of that hour.
 */
export function averageByWeekdayAndHour(hours: HourlyReading[]): WeekdayHour[] {
  const totalsByPosition = new Map<number, WeekdayHourTotals>();
  for (const hour of hours) {
    const newTotals = createWeekdayHourTotals(hour.hour);
    const position = (newTotals.weekday - 1) * HOURS_PER_DAY + newTotals.hourOfDay;
    let totals = totalsByPosition.get(position);
    if (totals === undefined) {
      totals = newTotals;
      totalsByPosition.set(position, totals);
    }
    addHourToTotals(totals, hour);
  }

  const weekdayHours: WeekdayHour[] = [];
  for (let position = 0; position < WEEKDAYS.length * HOURS_PER_DAY; position += 1) {
    const totals = totalsByPosition.get(position);
    if (totals !== undefined) {
      weekdayHours.push({
        weekday: totals.weekday,
        hourOfDay: totals.hourOfDay,
        averageEnergyKwh: totals.totalEnergyKwh / totals.hourCount,
        averagePriceEurMwh: totals.totalPriceEurMwh / totals.hourCount,
        priceLevel: mostFrequentPriceLevel(totals),
      });
    }
  }
  return weekdayHours;
}

async function getPreviousSummary(
  repository: ReadingsRepository,
  range: ReadingsRange,
  window: TimeWindow,
): Promise<ReadingsSummary | null> {
  const previousWindow = calculatePreviousWindow(range, window);
  if (previousWindow === null) {
    return null;
  }
  const previousHours = await repository.findHours(previousWindow);
  return summarizeHours(previousHours);
}

export async function getHourlyReadings(
  repository: ReadingsRepository,
  range: ReadingsRange,
): Promise<HourlyReadings> {
  const window = await getWindow(repository, range);
  const hours = await repository.findHours(window);

  return {
    period: window,
    weekdayHours: averageByWeekdayAndHour(hours),
    summary: summarizeHours(hours),
    previousSummary: await getPreviousSummary(repository, range, window),
  };
}

export function addEnergyShares(assets: AssetEnergy[]): AssetEnergyShare[] {
  let totalEnergyKwh = 0;
  for (const asset of assets) {
    totalEnergyKwh += asset.totalEnergyKwh;
  }

  const assetsWithShare: AssetEnergyShare[] = [];
  for (const asset of assets) {
    assetsWithShare.push({
      ...asset,
      energyShare: asset.totalEnergyKwh / totalEnergyKwh,
      highPriceEnergyShare: asset.highPriceEnergyKwh / asset.totalEnergyKwh,
    });
  }
  return assetsWithShare;
}

export async function getEnergyByAsset(
  repository: ReadingsRepository,
  range: ReadingsRange,
): Promise<AssetEnergyShare[]> {
  const window = await getWindow(repository, range);
  const assets = await repository.findAssets(window);
  return addEnergyShares(assets);
}
