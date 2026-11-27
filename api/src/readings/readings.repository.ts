import { asc, between, desc, eq, sql, sum, type SQL, type SQLWrapper } from 'drizzle-orm';
import type { Database } from '../db/client';
import { energyReadings } from '../db/schema';
import type {
  AssetEnergy,
  AssetFilter,
  AssetsQuery,
  HourlyReading,
  TimeWindow,
} from './readings.schemas';

export interface ReadingsRepository {
  /** The first and the last hour that have readings. */
  findDataPeriod(): Promise<TimeWindow>;
  findAssetNames(): Promise<string[]>;
  findHours(window: TimeWindow, asset: AssetFilter): Promise<HourlyReading[]>;
  findAssets(window: TimeWindow, query: AssetsQuery): Promise<AssetEnergy[]>;
}

const assetTotalEnergyMwh = sql`sum(${energyReadings.energyKwh}) / 1000`.mapWith(Number);
// The cost is the same formula as calculateCostEur in the service. Change both together.
// An asset that never ran in a HIGH price hour has no rows to add up, so the sum is null.
const assetHighPriceCostEur =
  sql`coalesce(sum(${energyReadings.energyKwh} * ${energyReadings.priceEurMwh} / 1000) filter (where ${energyReadings.priceLevel} = 'HIGH'), 0)`.mapWith(
    Number,
  );

/** The rows inside the window, and only those of the asset when one is given. */
function matchesFilter(window: TimeWindow, asset: AssetFilter): SQL {
  const isInWindow = between(energyReadings.measuredAt, window.start, window.end);
  if (asset === undefined) {
    return isInWindow;
  }
  return sql`${isInWindow} and ${eq(energyReadings.asset, asset)}`;
}

function findAssetSortColumn(sortBy: AssetsQuery['sortBy']): SQLWrapper {
  if (sortBy === 'asset') {
    return energyReadings.asset;
  }
  if (sortBy === 'highPriceCostEur') {
    return assetHighPriceCostEur;
  }
  return assetTotalEnergyMwh;
}

function buildAssetSortOrder(query: AssetsQuery): SQL {
  const sortColumn = findAssetSortColumn(query.sortBy);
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

  async function findAssets(window: TimeWindow, query: AssetsQuery): Promise<AssetEnergy[]> {
    // The asset name is the second sort key, so assets with equal values keep a stable order.
    return database
      .select({
        asset: energyReadings.asset,
        assetType: energyReadings.assetType,
        totalEnergyMwh: assetTotalEnergyMwh,
        highPriceCostEur: assetHighPriceCostEur,
      })
      .from(energyReadings)
      .where(between(energyReadings.measuredAt, window.start, window.end))
      .groupBy(energyReadings.asset, energyReadings.assetType)
      .orderBy(buildAssetSortOrder(query), asc(energyReadings.asset));
  }

  return { findDataPeriod, findAssetNames, findHours, findAssets };
}
