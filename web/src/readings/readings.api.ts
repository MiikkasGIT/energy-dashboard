import type { Reading, ReadingsPage, ReadingsQuery } from './readings.types';

// JSON has no date type, so the time arrives as an ISO string.
type ReadingJson = Omit<Reading, 'measuredAt'> & { measuredAt: string };
type ReadingsPageJson = Omit<ReadingsPage, 'content'> & { content: ReadingJson[] };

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
