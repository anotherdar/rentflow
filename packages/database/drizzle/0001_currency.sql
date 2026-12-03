ALTER TABLE "vehicles" ADD COLUMN "currency" text DEFAULT 'USD' NOT NULL;
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_currency_check" CHECK ("currency" IN ('DOP', 'USD'));
--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "currency" text DEFAULT 'USD' NOT NULL;
--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_currency_check" CHECK ("currency" IN ('DOP', 'USD'));
