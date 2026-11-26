export type PriceLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type SortField =
  'asset' | 'assetType' | 'measuredAt' | 'energyKwh' | 'priceEurMwh' | 'priceLevel';

export type SortDirection = 'asc' | 'desc';

export type ReadingsRange = '7d' | '28d' | 'all';

export interface Reading {
  id: string;
  externalId: string;
  asset: string;
  assetType: string;
  measuredAt: Date;
  energyKwh: number;
  priceEurMwh: number;
  priceLevel: PriceLevel;
}

export interface ReadingsPage {
  content: Reading[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

/** The name of the asset the page is filtered by, null for all assets. */
export type AssetFilter = string | null;

export interface ReadingsQuery {
  range: ReadingsRange;
  asset: AssetFilter;
  page: number;
  size: number;
  sortBy: SortField;
  direction: SortDirection;
}

/** The first and the last hour of a range. */
export interface Period {
  start: Date;
  end: Date;
}

/** The average of all hours of a range that fall on a workday and the same hour of the day. */
export interface WorkdayHour {
  /** 0 to 23. */
  hourOfDay: number;
  averageEnergyKwh: number;
  averagePriceEurMwh: number;
  priceLevel: PriceLevel;
}

export interface ReadingsSummary {
  totalEnergyMwh: number;
  averagePricePaidEurMwh: number;
  /** Share of the total energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: number;
  /** Share of the total cost that fell on HIGH price hours, between 0 and 1. */
  highPriceCostShare: number;
}

export interface HourlyReadings {
  period: Period;
  /** One entry per hour of the day, averaged over Monday to Friday. */
  workdayProfile: WorkdayHour[];
  summary: ReadingsSummary;
  /** The summary of the period of the same length right before, null for the range "all". */
  previousSummary: ReadingsSummary | null;
}

export interface AssetEnergyShare {
  asset: string;
  assetType: string;
  totalEnergyKwh: number;
  /** The cost of the energy that was used in HIGH price hours. */
  highPriceCostEur: number;
  /** Share of the total energy of all assets, between 0 and 1. */
  energyShare: number;
}
