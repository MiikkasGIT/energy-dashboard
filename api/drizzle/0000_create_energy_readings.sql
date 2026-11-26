CREATE TYPE "public"."price_level" AS ENUM('LOW', 'MEDIUM', 'HIGH');--> statement-breakpoint
CREATE TABLE "energy_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_id" text NOT NULL,
	"asset" text NOT NULL,
	"asset_type" text NOT NULL,
	"measured_at" timestamp with time zone NOT NULL,
	"energy_kwh" numeric NOT NULL,
	"price_eur_mwh" numeric NOT NULL,
	"price_level" "price_level" NOT NULL,
	CONSTRAINT "energy_readings_external_id_unique" UNIQUE("external_id")
);
