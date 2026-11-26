import { numeric, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const priceLevelEnum = pgEnum('price_level', ['LOW', 'MEDIUM', 'HIGH']);

export const energyReadings = pgTable('energy_readings', {
  id: uuid('id').primaryKey().defaultRandom(),
  externalId: text('external_id').notNull().unique(),
  asset: text('asset').notNull(),
  assetType: text('asset_type').notNull(),
  measuredAt: timestamp('measured_at', { withTimezone: true }).notNull(),
  energyKwh: numeric('energy_kwh', { mode: 'number' }).notNull(),
  priceEurMwh: numeric('price_eur_mwh', { mode: 'number' }).notNull(),
  priceLevel: priceLevelEnum('price_level').notNull(),
});

export type EnergyReading = typeof energyReadings.$inferSelect;
export type NewEnergyReading = typeof energyReadings.$inferInsert;
