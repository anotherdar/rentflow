PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`license_plate` text NOT NULL,
	`brand` text NOT NULL,
	`model` text NOT NULL,
	`year` integer NOT NULL,
	`daily_rate` integer NOT NULL,
	`status` text NOT NULL,
	`category` text DEFAULT 'SEDAN' NOT NULL,
	`image_url` text,
	`created_at` text NOT NULL,
	CONSTRAINT "vehicles_status_check" CHECK("__new_vehicles"."status" IN ('AVAILABLE', 'RENTED', 'MAINTENANCE')),
	CONSTRAINT "vehicles_category_check" CHECK("__new_vehicles"."category" IN ('SEDAN', 'SUV', 'COMPACT')),
	CONSTRAINT "vehicles_daily_rate_check" CHECK("__new_vehicles"."daily_rate" > 0),
	CONSTRAINT "vehicles_year_check" CHECK("__new_vehicles"."year" BETWEEN 1980 AND 2100),
	CONSTRAINT "vehicles_brand_check" CHECK(length(trim("__new_vehicles"."brand")) > 0),
	CONSTRAINT "vehicles_model_check" CHECK(length(trim("__new_vehicles"."model")) > 0),
	CONSTRAINT "vehicles_plate_check" CHECK(length(trim("__new_vehicles"."license_plate")) > 0)
);
--> statement-breakpoint
INSERT INTO `__new_vehicles`("id", "license_plate", "brand", "model", "year", "daily_rate", "status", "category", "image_url", "created_at") SELECT "id", "license_plate", "brand", "model", "year", "daily_rate", "status", 'SEDAN', "image_url", "created_at" FROM `vehicles`;--> statement-breakpoint
DROP TABLE `vehicles`;--> statement-breakpoint
ALTER TABLE `__new_vehicles` RENAME TO `vehicles`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `vehicles_license_plate_unique` ON `vehicles` (`license_plate`);--> statement-breakpoint
CREATE INDEX `vehicles_status_idx` ON `vehicles` (`status`);