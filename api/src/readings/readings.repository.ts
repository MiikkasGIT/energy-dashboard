import { asc, between, desc, sql, sum, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import { energyReadings, type EnergyReading } from '../db/schema';
import type { AssetEnergy, HourlyReading, ReadingsQuery, TimeWindow } from './readings.schemas';

export interface ReadingsRepository {
  /** The first and the last hour that have readings. */
  findDataPeriod(): Promise<TimeWindow>;
  findPage(query: ReadingsQuery, window: TimeWindow): Promise<EnergyReading[]>;
  count(window: TimeWindow): Promise<number>;
  findHours(window: TimeWindow): Promise<HourlyReading[]>;
  findAssets(window: TimeWindow): Promise<AssetEnergy[]>;
}

function isInWindow(window: TimeWindow): SQL {
  return between(energyReadings.measuredAt, window.start, window.end);
}

function buildSortOrder(query: ReadingsQuery): SQL {
  const sortColumn = energyReadings[query.sortBy];
  if (query.direction === 'desc') {
    return desc(sortColumn);
  }
  return asc(sortColumn);
}

export function createReadingsRepository(database: Database): ReadingsRepository {
  async function findDataPeriod(): Promise<TimeWindow> {
    // An aggregate without GROUP BY returns exactly one row. The table is never empty,
    // the import runs before the server starts.
    const rows = await database
      .select({
        start: sql<Date>`min(${energyReadings.measuredAt})`.mapWith(energyReadings.measuredAt),
        end: sql<Date>`max(${energyReadings.measuredAt})`.mapWith(energyReadings.measuredAt),
      })
      .from(energyReadings);
    return rows[0]!;
  }

  async function findPage(query: ReadingsQuery, window: TimeWindow): Promise<EnergyReading[]> {
    // The id is the second sort key, so rows with equal values keep a stable order across pages.
    return database
      .select()
      .from(energyReadings)
      .where(isInWindow(window))
      .orderBy(buildSortOrder(query), asc(energyReadings.id))
      .limit(query.size)
      .offset(query.page * query.size);
  }

  async function count(window: TimeWindow): Promise<number> {
    return database.$count(energyReadings, isInWindow(window));
  }

  async function findHours(window: TimeWindow): Promise<HourlyReading[]> {
    return database
      .select({
        hour: energyReadings.measuredAt,
        totalEnergyKwh: sum(energyReadings.energyKwh).mapWith(Number),
        priceEurMwh: energyReadings.priceEurMwh,
        priceLevel: energyReadings.priceLevel,
      })
      .from(energyReadings)
      .where(isInWindow(window))
      .groupBy(energyReadings.measuredAt, energyReadings.priceEurMwh, energyReadings.priceLevel)
      .orderBy(asc(energyReadings.measuredAt));
  }

  async function findAssets(window: TimeWindow): Promise<AssetEnergy[]> {
    const totalEnergyKwh = sum(energyReadings.energyKwh).mapWith(Number);
    // An asset that never ran in a HIGH price hour has no rows to add up, so the sum is null.
    const highPriceEnergyKwh =
      sql`coalesce(sum(${energyReadings.energyKwh}) filter (where ${energyReadings.priceLevel} = 'HIGH'), 0)`.mapWith(
        Number,
      );

    return database
      .select({
        asset: energyReadings.asset,
        assetType: energyReadings.assetType,
        totalEnergyKwh,
        highPriceEnergyKwh,
      })
      .from(energyReadings)
      .where(isInWindow(window))
      .groupBy(energyReadings.asset, energyReadings.assetType)
      .orderBy(desc(totalEnergyKwh));
  }

  return { findDataPeriod, findPage, count, findHours, findAssets };
}
