import type {
  AssetEnergyShare,
  AssetFilter,
  AssetSortField,
  HourlyReadings,
  Period,
  ReadingsRange,
  SortDirection,
} from './readings.types';

// JSON has no date type, so the times arrive as ISO strings.
type PeriodJson = Record<keyof Period, string>;
type HourlyReadingsJson = Omit<HourlyReadings, 'period'> & { period: PeriodJson };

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

export async function fetchEnergyByAsset(
  range: ReadingsRange,
  sortBy: AssetSortField,
  direction: SortDirection,
): Promise<AssetEnergyShare[]> {
  const parameters = new URLSearchParams({ range, sortBy, direction });
  const response = await fetch(`/api/readings/by-asset?${parameters.toString()}`);
  if (!response.ok) {
    throw new Error(`Loading energy by asset failed with status ${response.status}`);
  }
  return response.json();
}
