import type { ReadingsRepository } from './readings.repository';
import type {
  AssetEnergy,
  AssetEnergyShare,
  AssetFilter,
  HourlyReading,
  HourlyReadings,
  ReadingsPage,
  ReadingsQuery,
  ReadingsRange,
  ReadingsSummary,
  TimeWindow,
  WorkdayHour,
} from './readings.schemas';

const KWH_PER_MWH = 1000;
const HOURS_PER_DAY = 24;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

// Weekdays and hours of the day are counted in the local time of the plant, not of the server.
const PLANT_TIME_ZONE = 'Europe/Berlin';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WORKDAYS_PER_WEEK = 5;
const plantTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: PLANT_TIME_ZONE,
  weekday: 'short',
  hour: '2-digit',
  hourCycle: 'h23',
});

interface PlantTime {
  /** 1 for Monday to 7 for Sunday. */
  weekday: number;
  hourOfDay: number;
}

interface WorkdayHourTotals {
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
  asset: AssetFilter,
): Promise<ReadingsPage> {
  const window = await getWindow(repository, query.range);
  const content = await repository.findPage(query, window, asset);
  const totalElements = await repository.count(window, asset);
  const totalPages = Math.ceil(totalElements / query.size);

  return {
    content,
    totalElements,
    totalPages,
    page: query.page,
    size: query.size,
  };
}

/** What the energy of one hour cost at the day-ahead price of that hour. */
function calculateCostEur(hour: HourlyReading): number {
  return (hour.totalEnergyKwh / KWH_PER_MWH) * hour.priceEurMwh;
}

export function summarizeHours(hours: HourlyReading[]): ReadingsSummary {
  let totalEnergyKwh = 0;
  let highPriceEnergyKwh = 0;
  let totalCostEur = 0;
  let highPriceCostEur = 0;

  for (const hour of hours) {
    totalEnergyKwh += hour.totalEnergyKwh;
    totalCostEur += calculateCostEur(hour);
    if (hour.priceLevel === 'HIGH') {
      highPriceEnergyKwh += hour.totalEnergyKwh;
      highPriceCostEur += calculateCostEur(hour);
    }
  }

  const totalEnergyMwh = totalEnergyKwh / KWH_PER_MWH;

  return {
    totalEnergyMwh,
    averagePricePaidEurMwh: totalCostEur / totalEnergyMwh,
    highPriceEnergyShare: highPriceEnergyKwh / totalEnergyKwh,
    highPriceCostShare: highPriceCostEur / totalCostEur,
  };
}

function toPlantTime(time: Date): PlantTime {
  const plantTime: PlantTime = { weekday: 0, hourOfDay: 0 };
  for (const part of plantTimeFormat.formatToParts(time)) {
    if (part.type === 'weekday') {
      plantTime.weekday = WEEKDAYS.indexOf(part.value) + 1;
    }
    if (part.type === 'hour') {
      plantTime.hourOfDay = Number(part.value);
    }
  }
  return plantTime;
}

function createWorkdayHourTotals(): WorkdayHourTotals {
  return {
    hourCount: 0,
    totalEnergyKwh: 0,
    totalPriceEurMwh: 0,
    lowPriceHourCount: 0,
    highPriceHourCount: 0,
  };
}

/** The price level that more than half of the added hours had, MEDIUM when there is no such level. */
function mostFrequentPriceLevel(totals: WorkdayHourTotals): WorkdayHour['priceLevel'] {
  if (totals.highPriceHourCount * 2 > totals.hourCount) {
    return 'HIGH';
  }
  if (totals.lowPriceHourCount * 2 > totals.hourCount) {
    return 'LOW';
  }
  return 'MEDIUM';
}

function addHourToTotals(totals: WorkdayHourTotals, hour: HourlyReading): void {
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

function addWorkdayHours(totalsByHourOfDay: WorkdayHourTotals[], hours: HourlyReading[]): void {
  for (const hour of hours) {
    const plantTime = toPlantTime(hour.hour);
    if (plantTime.weekday <= WORKDAYS_PER_WEEK) {
      addHourToTotals(totalsByHourOfDay[plantTime.hourOfDay]!, hour);
    }
  }
}

/** Averages the hours of Monday to Friday that fall on the same hour of the day, 0:00 first. */
export function averageWorkdayProfile(hours: HourlyReading[]): WorkdayHour[] {
  const totalsByHourOfDay: WorkdayHourTotals[] = [];
  for (let hourOfDay = 0; hourOfDay < HOURS_PER_DAY; hourOfDay += 1) {
    totalsByHourOfDay.push(createWorkdayHourTotals());
  }
  addWorkdayHours(totalsByHourOfDay, hours);

  const workdayProfile: WorkdayHour[] = [];
  for (let hourOfDay = 0; hourOfDay < HOURS_PER_DAY; hourOfDay += 1) {
    const totals = totalsByHourOfDay[hourOfDay]!;
    if (totals.hourCount > 0) {
      workdayProfile.push({
        hourOfDay,
        averageEnergyKwh: totals.totalEnergyKwh / totals.hourCount,
        averagePriceEurMwh: totals.totalPriceEurMwh / totals.hourCount,
        priceLevel: mostFrequentPriceLevel(totals),
      });
    }
  }
  return workdayProfile;
}

async function getPreviousSummary(
  repository: ReadingsRepository,
  range: ReadingsRange,
  window: TimeWindow,
  asset: AssetFilter,
): Promise<ReadingsSummary | null> {
  const previousWindow = calculatePreviousWindow(range, window);
  if (previousWindow === null) {
    return null;
  }
  const previousHours = await repository.findHours(previousWindow, asset);
  return summarizeHours(previousHours);
}

export async function getHourlyReadings(
  repository: ReadingsRepository,
  range: ReadingsRange,
  asset: AssetFilter,
): Promise<HourlyReadings> {
  const window = await getWindow(repository, range);
  const hours = await repository.findHours(window, asset);

  return {
    period: window,
    workdayProfile: averageWorkdayProfile(hours),
    summary: summarizeHours(hours),
    previousSummary: await getPreviousSummary(repository, range, window, asset),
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
    });
  }
  return assetsWithShare;
}

export async function getEnergyByAsset(
  repository: ReadingsRepository,
  range: ReadingsRange,
  asset: AssetFilter,
): Promise<AssetEnergyShare[]> {
  const window = await getWindow(repository, range);
  const assets = await repository.findAssets(window, asset);
  return addEnergyShares(assets);
}
