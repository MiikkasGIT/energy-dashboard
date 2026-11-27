import { z } from 'zod';
import { priceLevelEnum, type EnergyReading } from '../db/schema';

export const RANGES = ['7d', '28d', 'all'] as const;

export const rangeQuerySchema = z.object({
  range: z.enum(RANGES).default('7d'),
});

export type ReadingsRange = z.infer<typeof rangeQuerySchema>['range'];

/** Whether the asset has readings is checked in the route, the names come from the database. */
export const hourlyQuerySchema = rangeQuerySchema.extend({
  asset: z.string().optional(),
});

/** The name of the asset to show, undefined for all assets. */
export type AssetFilter = string | undefined;

/** The first and the last hour that belong to a range, both included. */
export interface TimeWindow {
  start: Date;
  end: Date;
}

const ASSET_SORT_FIELDS = ['asset', 'totalEnergyMwh', 'highPriceCostEur'] as const;

export const assetsQuerySchema = rangeQuerySchema.extend({
  sortBy: z.enum(ASSET_SORT_FIELDS).default('totalEnergyMwh'),
  direction: z.enum(['asc', 'desc']).default('desc'),
});

export type AssetsQuery = z.infer<typeof assetsQuerySchema>;

/** All readings of one hour added up. Price and price level are the same for every asset in an hour. */
export type HourlyReading = Pick<EnergyReading, 'priceEurMwh' | 'priceLevel'> & {
  hour: Date;
  totalEnergyKwh: number;
};

export const assetEnergyShareSchema = z.object({
  asset: z.string(),
  assetType: z.string(),
  totalEnergyMwh: z.number(),
  /** The cost of the energy that was used in HIGH price hours. */
  highPriceCostEur: z.number(),
  /** Share of the total energy of all assets, between 0 and 1. */
  energyShare: z.number(),
});

export const energyByAssetSchema = z.array(assetEnergyShareSchema);

export type AssetEnergyShare = z.infer<typeof assetEnergyShareSchema>;

/** All readings of one asset added up, before the share is known. */
export type AssetEnergy = Omit<AssetEnergyShare, 'energyShare'>;

export const readingsSummarySchema = z.object({
  totalEnergyMwh: z.number(),
  /** Energy-weighted average price: total cost divided by total energy. */
  averagePricePaidEurMwh: z.number(),
  /** Share of the total energy that was used in HIGH price hours, between 0 and 1. */
  highPriceEnergyShare: z.number(),
  /** Share of the total cost that fell on HIGH price hours, between 0 and 1. */
  highPriceCostShare: z.number(),
});

export type ReadingsSummary = z.infer<typeof readingsSummarySchema>;

/** The average of all hours of a range that fall on a workday and the same hour of the day. */
export const workdayHourSchema = z.object({
  /** 0 to 23, in the time zone of the plant. */
  hourOfDay: z.number(),
  averageEnergyKwh: z.number(),
  averagePriceEurMwh: z.number(),
  priceLevel: z.enum(priceLevelEnum.enumValues),
});

export type WorkdayHour = z.infer<typeof workdayHourSchema>;

export const hourlyReadingsSchema = z.object({
  /** The first and the last hour of the range, both included. */
  period: z.object({ start: z.date(), end: z.date() }),
  /** One entry per hour of the day, averaged over Monday to Friday. */
  workdayProfile: z.array(workdayHourSchema),
  summary: readingsSummarySchema,
  /** The summary of the period of the same length right before, null for the range "all". */
  previousSummary: readingsSummarySchema.nullable(),
});

export type HourlyReadings = z.infer<typeof hourlyReadingsSchema>;
