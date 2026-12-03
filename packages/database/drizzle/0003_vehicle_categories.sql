PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `vehicle_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "vehicle_categories_status_check" CHECK("vehicle_categories"."status" IN ('ACTIVE', 'INACTIVE')),
	CONSTRAINT "vehicle_categories_name_check" CHECK(length(trim("vehicle_categories"."name")) > 0 AND length("vehicle_categories"."name") <= 80),
	CONSTRAINT "vehicle_categories_description_check" CHECK(length("vehicle_categories"."description") <= 240)
);
--> statement-breakpoint
INSERT INTO `vehicle_categories` ("id", "name", "description", "status", "created_at")
SELECT
	CASE "category"
		WHEN 'SEDAN' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000001'
		WHEN 'SUV' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000002'
		WHEN 'COMPACT' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000003'
	END,
	CASE "category"
		WHEN 'SEDAN' THEN 'Sedan'
		WHEN 'SUV' THEN 'SUV'
		WHEN 'COMPACT' THEN 'Compact'
	END,
	'',
	'ACTIVE',
	'2026-01-01T00:00:00.000Z'
FROM `vehicles`
GROUP BY "category";
--> statement-breakpoint
CREATE TABLE `__new_vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`license_plate` text NOT NULL,
	`brand` text NOT NULL,
	`model` text NOT NULL,
	`year` integer NOT NULL,
	`daily_rate` integer NOT NULL,
	`status` text NOT NULL,
	`category_id` text NOT NULL,
	`image_url` text,
	`created_at` text NOT NULL,
	CONSTRAINT "vehicles_status_check" CHECK("__new_vehicles"."status" IN ('AVAILABLE', 'RENTED', 'MAINTENANCE')),
	CONSTRAINT "vehicles_daily_rate_check" CHECK("__new_vehicles"."daily_rate" > 0),
	CONSTRAINT "vehicles_year_check" CHECK("__new_vehicles"."year" BETWEEN 1980 AND 2100),
	CONSTRAINT "vehicles_brand_check" CHECK(length(trim("__new_vehicles"."brand")) > 0),
	CONSTRAINT "vehicles_model_check" CHECK(length(trim("__new_vehicles"."model")) > 0),
	CONSTRAINT "vehicles_plate_check" CHECK(length(trim("__new_vehicles"."license_plate")) > 0),
	CONSTRAINT "vehicles_category_id_vehicles_id_fk" FOREIGN KEY ("category_id") REFERENCES "vehicle_categories"("id") ON UPDATE cascade ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `__new_vehicles`("id", "license_plate", "brand", "model", "year", "daily_rate", "status", "category_id", "image_url", "created_at")
SELECT
	"id",
	"license_plate",
	"brand",
	"model",
	"year",
	"daily_rate",
	"status",
	CASE "category"
		WHEN 'SEDAN' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000001'
		WHEN 'SUV' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000002'
		WHEN 'COMPACT' THEN '6f0c1c2a-7b41-4c1e-9a10-000000000003'
	END,
	"image_url",
	"created_at"
FROM `vehicles`;
--> statement-breakpoint
DROP TABLE `vehicles`;--> statement-breakpoint
ALTER TABLE `__new_vehicles` RENAME TO `vehicles`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `vehicles_license_plate_unique` ON `vehicles` (`license_plate`);--> statement-breakpoint
CREATE INDEX `vehicles_status_idx` ON `vehicles` (`status`);--> statement-breakpoint
CREATE INDEX `vehicles_category_idx` ON `vehicles` (`category_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vehicle_categories_name_lower_idx` ON `vehicle_categories` (lower(`name`));
