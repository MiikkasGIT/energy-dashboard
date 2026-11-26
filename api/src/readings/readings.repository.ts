import { asc, between, desc, eq, sql, sum, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import { energyReadings, type EnergyReading } from '../db/schema';
import type {
  AssetEnergy,
  AssetFilter,
  HourlyReading,
  ReadingsQuery,
  TimeWindow,
} from './readings.schemas';

export interface ReadingsRepository {
  /** The first and the last hour that have readings. */
  findDataPeriod(): Promise<TimeWindow>;
  findAssetNames(): Promise<string[]>;
  findPage(query: ReadingsQuery, window: TimeWindow, asset: AssetFilter): Promise<EnergyReading[]>;
  count(window: TimeWindow, asset: AssetFilter): Promise<number>;
  findHours(window: TimeWindow, asset: AssetFilter): Promise<HourlyReading[]>;
  findAssets(window: TimeWindow, asset: AssetFilter): Promise<AssetEnergy[]>;
}

/** The rows inside the window, and only those of the asset when one is given. */
function matchesFilter(window: TimeWindow, asset: AssetFilter): SQL {
  const isInWindow = between(energyReadings.measuredAt, window.start, window.end);
  if (asset === undefined) {
    return isInWindow;
  }
  return sql`${isInWindow} and ${eq(energyReadings.asset, asset)}`;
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

  async function findAssetNames(): Promise<string[]> {
    const rows = await database
      .selectDistinct({ asset: energyReadings.asset })
      .from(energyReadings);
    const assetNames: string[] = [];
    for (const row of rows) {
      assetNames.push(row.asset);
    }
    return assetNames;
  }

  async function findPage(
    query: ReadingsQuery,
    window: TimeWindow,
    asset: AssetFilter,
  ): Promise<EnergyReading[]> {
    // The id is the second sort key, so rows with equal values keep a stable order across pages.
    return database
      .select()
      .from(energyReadings)
      .where(matchesFilter(window, asset))
      .orderBy(buildSortOrder(query), asc(energyReadings.id))
      .limit(query.size)
      .offset(query.page * query.size);
  }

  async function count(window: TimeWindow, asset: AssetFilter): Promise<number> {
    return database.$count(energyReadings, matchesFilter(window, asset));
  }

  async function findHours(window: TimeWindow, asset: AssetFilter): Promise<HourlyReading[]> {
    return database
      .select({
        hour: energyReadings.measuredAt,
        totalEnergyKwh: sum(energyReadings.energyKwh).mapWith(Number),
        priceEurMwh: energyReadings.priceEurMwh,
        priceLevel: energyReadings.priceLevel,
      })
      .from(energyReadings)
      .where(matchesFilter(window, asset))
      .groupBy(energyReadings.measuredAt, energyReadings.priceEurMwh, energyReadings.priceLevel)
      .orderBy(asc(energyReadings.measuredAt));
  }

  async function findAssets(window: TimeWindow, asset: AssetFilter): Promise<AssetEnergy[]> {
    const totalEnergyKwh = sum(energyReadings.energyKwh).mapWith(Number);
    // An asset that never ran in a HIGH price hour has no rows to add up, so the sum is null.
    const highPriceCostEur =
      sql`coalesce(sum(${energyReadings.energyKwh} * ${energyReadings.priceEurMwh} / 1000) filter (where ${energyReadings.priceLevel} = 'HIGH'), 0)`.mapWith(
        Number,
      );

    return database
      .select({
        asset: energyReadings.asset,
        assetType: energyReadings.assetType,
        totalEnergyKwh,
        highPriceCostEur,
      })
      .from(energyReadings)
      .where(matchesFilter(window, asset))
      .groupBy(energyReadings.asset, energyReadings.assetType)
      .orderBy(desc(totalEnergyKwh));
  }

  return { findDataPeriod, findAssetNames, findPage, count, findHours, findAssets };
}
