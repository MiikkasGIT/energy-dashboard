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

export const RANGES = ['7d', '28d', 'all'] as const;

export const rangeQuerySchema = z.object({
  range: z.enum(RANGES).default('7d'),
});

export type ReadingsRange = z.infer<typeof rangeQuerySchema>['range'];

/** The optional filter for one asset. Only the names of the assets that have readings are valid. */
export function createAssetQuerySchema(
  assetNames: string[],
): z.ZodObject<{ asset: z.ZodOptional<z.ZodString> }> {
  return z.object({
    asset: z
      .string()
      .refine((asset: string): boolean => {
        return assetNames.includes(asset);
      })
      .optional(),
  });
}

/** The name of the asset to show, undefined for all assets. */
export type AssetFilter = string | undefined;

/** The first and the last hour that belong to a range, both included. */
export interface TimeWindow {
  start: Date;
  end: Date;
}

export const readingsQuerySchema = rangeQuerySchema.extend({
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

/** All readings of one asset added up. */
export type AssetEnergy = Pick<EnergyReading, 'asset' | 'assetType'> & {
  totalEnergyKwh: number;
  /** The cost of the energy that was used in HIGH price hours. */
  highPriceCostEur: number;
};

export type AssetEnergyShare = AssetEnergy & {
  /** Share of the total energy of all assets, between 0 and 1. */
  energyShare: number;
};

export interface ReadingsSummary {
  totalEnergyMwh: number;
  /** Energy-weighted average price: total cost divided by total energy. */
  averagePricePaidEurMwh: number;
  /** Share of the total energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: number;
  /** Share of the total cost that fell on HIGH price hours, between 0 and 1. */
  highPriceCostShare: number;
}

/** The average of all hours of a range that fall on a workday and the same hour of the day. */
export type WorkdayHour = Pick<EnergyReading, 'priceLevel'> & {
  /** 0 to 23, in the time zone of the plant. */
  hourOfDay: number;
  averageEnergyKwh: number;
  averagePriceEurMwh: number;
};

export interface HourlyReadings {
  period: TimeWindow;
  /** One entry per hour of the day, averaged over Monday to Friday. */
  workdayProfile: WorkdayHour[];
  summary: ReadingsSummary;
  /** The summary of the period of the same length right before, null for the range "all". */
  previousSummary: ReadingsSummary | null;
}
