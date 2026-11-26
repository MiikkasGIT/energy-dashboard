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

export interface ReadingsQuery {
  range: ReadingsRange;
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

/** The average of all hours of a range that fall on the same weekday and hour of the day. */
export interface WeekdayHour {
  /** 1 for Monday to 7 for Sunday. */
  weekday: number;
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
}

export interface HourlyReadings {
  period: Period;
  weekdayHours: WeekdayHour[];
  summary: ReadingsSummary;
  /** The summary of the period of the same length right before, null for the range "all". */
  previousSummary: ReadingsSummary | null;
}

export interface AssetEnergyShare {
  asset: string;
  assetType: string;
  totalEnergyKwh: number;
  highPriceEnergyKwh: number;
  /** Share of the total energy of all assets, between 0 and 1. */
  energyShare: number;
  /** Share of this asset's energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: number;
}
