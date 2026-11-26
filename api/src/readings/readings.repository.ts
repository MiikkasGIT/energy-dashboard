import { asc, desc, sum, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import { energyReadings, type EnergyReading } from '../db/schema';
import type { HourlyReading, ReadingsQuery } from './readings.schemas';

export interface ReadingsRepository {
  findPage(query: ReadingsQuery): Promise<EnergyReading[]>;
  count(): Promise<number>;
  findHours(): Promise<HourlyReading[]>;
}

function buildSortOrder(query: ReadingsQuery): SQL {
  const sortColumn = energyReadings[query.sortBy];
  if (query.direction === 'desc') {
    return desc(sortColumn);
  }
  return asc(sortColumn);
}

export function createReadingsRepository(database: Database): ReadingsRepository {
  async function findPage(query: ReadingsQuery): Promise<EnergyReading[]> {
    // The id is the second sort key, so rows with equal values keep a stable order across pages.
    return database
      .select()
      .from(energyReadings)
      .orderBy(buildSortOrder(query), asc(energyReadings.id))
      .limit(query.size)
      .offset(query.page * query.size);
  }

  async function count(): Promise<number> {
    return database.$count(energyReadings);
  }

  async function findHours(): Promise<HourlyReading[]> {
    return database
      .select({
        hour: energyReadings.measuredAt,
        totalEnergyKwh: sum(energyReadings.energyKwh).mapWith(Number),
        priceEurMwh: energyReadings.priceEurMwh,
        priceLevel: energyReadings.priceLevel,
      })
      .from(energyReadings)
      .groupBy(energyReadings.measuredAt, energyReadings.priceEurMwh, energyReadings.priceLevel)
      .orderBy(asc(energyReadings.measuredAt));
  }

  return { findPage, count, findHours };
}
