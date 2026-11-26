import type {
  HourlyReading,
  HourlyReadings,
  Reading,
  ReadingsPage,
  ReadingsQuery,
} from './readings.types';

// JSON has no date type, so the time arrives as an ISO string.
type ReadingJson = Omit<Reading, 'measuredAt'> & { measuredAt: string };
type ReadingsPageJson = Omit<ReadingsPage, 'content'> & { content: ReadingJson[] };
type HourlyReadingJson = Omit<HourlyReading, 'hour'> & { hour: string };
type HourlyReadingsJson = Omit<HourlyReadings, 'hours'> & { hours: HourlyReadingJson[] };

function buildReadingsUrl(query: ReadingsQuery): string {
  const parameters = new URLSearchParams({
    page: String(query.page),
    size: String(query.size),
    sortBy: query.sortBy,
    direction: query.direction,
  });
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

function parseHours(hoursJson: HourlyReadingJson[]): HourlyReading[] {
  const hours: HourlyReading[] = [];
  for (const hourJson of hoursJson) {
    hours.push({ ...hourJson, hour: new Date(hourJson.hour) });
  }
  return hours;
}

export async function fetchHourlyReadings(): Promise<HourlyReadings> {
  const response = await fetch('/api/readings/hourly');
  if (!response.ok) {
    throw new Error(`Loading hourly readings failed with status ${response.status}`);
  }
  const hourlyReadingsJson: HourlyReadingsJson = await response.json();
  return { ...hourlyReadingsJson, hours: parseHours(hourlyReadingsJson.hours) };
}
