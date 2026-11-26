export type PriceLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type SortField =
  'asset' | 'assetType' | 'measuredAt' | 'energyKwh' | 'priceEurMwh' | 'priceLevel';

export type SortDirection = 'asc' | 'desc';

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
  page: number;
  size: number;
  sortBy: SortField;
  direction: SortDirection;
}

export interface HourlyReading {
  hour: Date;
  totalEnergyKwh: number;
  priceEurMwh: number;
  priceLevel: PriceLevel;
}

export interface ReadingsSummary {
  totalEnergyMwh: number;
  averagePricePaidEurMwh: number;
  /** Share of the total energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: number;
}

export interface HourlyReadings {
  hours: HourlyReading[];
  summary: ReadingsSummary;
}
