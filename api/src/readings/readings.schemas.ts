import { z } from 'zod';
import type { EnergyReading } from '../db/schema';

export const SORTABLE_FIELDS = [
  'asset',
  'assetType',
  'measuredAt',
  'energyKwh',
  'priceEurMwh',
  'priceLevel',
] as const;

export const MAX_PAGE_SIZE = 100;

export const readingsQuerySchema = z.object({
  page: z.coerce.number().int().min(0).default(0),
  size: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(10),
  sortBy: z.enum(SORTABLE_FIELDS).default('measuredAt'),
  direction: z.enum(['asc', 'desc']).default('asc'),
});

export type ReadingsQuery = z.infer<typeof readingsQuerySchema>;

export interface ReadingsPage {
  content: EnergyReading[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

/** All readings of one hour added up. Price and price level are the same for every asset in an hour. */
export type HourlyReading = Pick<EnergyReading, 'priceEurMwh' | 'priceLevel'> & {
  hour: Date;
  totalEnergyKwh: number;
};

export interface ReadingsSummary {
  totalEnergyMwh: number;
  /** Energy-weighted average price: total cost divided by total energy. */
  averagePricePaidEurMwh: number;
  /** Share of the total energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: number;
}

export interface HourlyReadings {
  hours: HourlyReading[];
  summary: ReadingsSummary;
}
