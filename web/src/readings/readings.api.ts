import type {
  AssetEnergyShare,
  AssetFilter,
  AssetSortField,
  HourlyReadings,
  JsonOf,
  ReadingsRange,
  SortDirection,
} from './readings.types';

type HourlyReadingsJson = JsonOf<HourlyReadings>;

function parsePeriod(periodJson: HourlyReadingsJson['period']): HourlyReadings['period'] {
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
  signal: AbortSignal,
): Promise<HourlyReadings> {
  const response = await fetch(buildHourlyReadingsUrl(range, asset), { signal });
  if (!response.ok) {
    throw new Error(`Loading hourly readings failed with status ${response.status}`);
  }
  const hourlyReadingsJson: HourlyReadingsJson = await response.json();
  return { ...hourlyReadingsJson, period: parsePeriod(hourlyReadingsJson.period) };
}

export async function fetchEnergyByAsset(
  range: ReadingsRange,
  sortBy: AssetSortField,
  direction: SortDirection,
  signal: AbortSignal,
): Promise<AssetEnergyShare[]> {
  const parameters = new URLSearchParams({ range, sortBy, direction });
  const response = await fetch(`/api/readings/by-asset?${parameters.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Loading energy by asset failed with status ${response.status}`);
  }
  return response.json();
}
