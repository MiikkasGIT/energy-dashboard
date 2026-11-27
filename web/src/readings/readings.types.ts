// The response types are the ones the API infers from its Zod schemas. They are imported as
// types only, so no code of the API ends up in the bundle.
export type {
  AssetEnergyShare,
  HourlyReadings,
  ReadingsSummary,
  WorkdayHour,
} from 'api/src/readings/readings.schemas';

/** A response as it arrives: JSON has no date type, so every date is an ISO string. */
export type JsonOf<Value> = Value extends Date
  ? string
  : Value extends object
    ? { [Key in keyof Value]: JsonOf<Value[Key]> }
    : Value;

/** The columns "Consumption by asset" can be sorted by. */
export type AssetSortField = 'asset' | 'totalEnergyMwh' | 'highPriceCostEur';

export type SortDirection = 'asc' | 'desc';

export type ReadingsRange = '7d' | '28d' | 'all';

/** The name of the asset the page is filtered by, null for all assets. */
export type AssetFilter = string | null;
