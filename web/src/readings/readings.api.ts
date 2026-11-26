import type {
  AssetEnergyShare,
  AssetFilter,
  HourlyReadings,
  Period,
  Reading,
  ReadingsPage,
  ReadingsQuery,
  ReadingsRange,
} from './readings.types';

// JSON has no date type, so the time arrives as an ISO string.
type ReadingJson = Omit<Reading, 'measuredAt'> & { measuredAt: string };
type ReadingsPageJson = Omit<ReadingsPage, 'content'> & { content: ReadingJson[] };
type PeriodJson = Record<keyof Period, string>;
type HourlyReadingsJson = Omit<HourlyReadings, 'period'> & { period: PeriodJson };

function buildReadingsUrl(query: ReadingsQuery): string {
  const parameters = new URLSearchParams({
    range: query.range,
    page: String(query.page),
    size: String(query.size),
    sortBy: query.sortBy,
    direction: query.direction,
  });
  if (query.asset !== null) {
    parameters.set('asset', query.asset);
  }
  return `/api/readings?${parameters.toString()}`;
}

function parseReadings(readingsJson: ReadingJson[]): Reading[] {
  const readings: Reading[] = [];
  for (const readingJson of readingsJson) {
    readings.push({ ...readingJson, measuredAt: new Date(readingJson.measuredAt) });
  }
  return readings;
}

export async function fetchReadings(query: ReadingsQuery): Promise<ReadingsPage> {
  const response = await fetch(buildReadingsUrl(query));
  if (!response.ok) {
    throw new Error(`Loading readings failed with status ${response.status}`);
  }
  const pageJson: ReadingsPageJson = await response.json();
  return { ...pageJson, content: parseReadings(pageJson.content) };
}

function parsePeriod(periodJson: PeriodJson): Period {
  return { start: new Date(periodJson.start), end: new Date(periodJson.end) };
}

function buildHourlyReadingsUrl(range: ReadingsRange, asset: AssetFilter): string {
  const parameters = new URLSearchParams({ range });
  if (asset !== null) {
    parameters.set('asset', asset);
  }
  return `/api/readings/hourly?${parameters.toString()}`;
}

export async function fetchHourlyReadings(
  range: ReadingsRange,
  asset: AssetFilter,
): Promise<HourlyReadings> {
  const response = await fetch(buildHourlyReadingsUrl(range, asset));
  if (!response.ok) {
    throw new Error(`Loading hourly readings failed with status ${response.status}`);
  }
  const hourlyReadingsJson: HourlyReadingsJson = await response.json();
  return { ...hourlyReadingsJson, period: parsePeriod(hourlyReadingsJson.period) };
}

export async function fetchEnergyByAsset(range: ReadingsRange): Promise<AssetEnergyShare[]> {
  const response = await fetch(`/api/readings/by-asset?range=${range}`);
  if (!response.ok) {
    throw new Error(`Loading energy by asset failed with status ${response.status}`);
  }
  return response.json();
}
