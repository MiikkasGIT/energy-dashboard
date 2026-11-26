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
