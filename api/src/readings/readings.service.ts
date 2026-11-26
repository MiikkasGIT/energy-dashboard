import type { ReadingsRepository } from './readings.repository';
import type {
  HourlyReading,
  HourlyReadings,
  ReadingsPage,
  ReadingsQuery,
  ReadingsSummary,
} from './readings.schemas';

const KWH_PER_MWH = 1000;

export async function getReadingsPage(
  repository: ReadingsRepository,
  query: ReadingsQuery,
): Promise<ReadingsPage> {
  const content = await repository.findPage(query);
  const totalElements = await repository.count();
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

export async function getHourlyReadings(repository: ReadingsRepository): Promise<HourlyReadings> {
  const hours = await repository.findHours();
  const summary = summarizeHours(hours);

  return { hours, summary };
}
