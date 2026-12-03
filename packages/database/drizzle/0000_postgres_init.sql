CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"phone" text,
	"document_url" text,
	"created_at" text NOT NULL,
	CONSTRAINT "users_role_check" CHECK ("role" IN ('CLIENT', 'ADMIN')),
	CONSTRAINT "users_full_name_check" CHECK (length(trim("full_name")) > 0),
	CONSTRAINT "users_password_hash_check" CHECK (length("password_hash") > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");
--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" ("role");
--> statement-breakpoint
CREATE TABLE "vehicle_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "vehicle_categories_status_check" CHECK ("status" IN ('ACTIVE', 'INACTIVE')),
	CONSTRAINT "vehicle_categories_name_check" CHECK (length(trim("name")) > 0 AND length("name") <= 80),
	CONSTRAINT "vehicle_categories_description_check" CHECK (length("description") <= 240)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "vehicle_categories_name_lower_idx" ON "vehicle_categories" (lower("name"));
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" text PRIMARY KEY NOT NULL,
	"license_plate" text NOT NULL,
	"brand" text NOT NULL,
	"model" text NOT NULL,
	"year" integer NOT NULL,
	"daily_rate" integer NOT NULL,
	"status" text NOT NULL,
	"category_id" text NOT NULL,
	"image_url" text,
	"created_at" text NOT NULL,
	CONSTRAINT "vehicles_status_check" CHECK ("status" IN ('AVAILABLE', 'RENTED', 'MAINTENANCE')),
	CONSTRAINT "vehicles_daily_rate_check" CHECK ("daily_rate" > 0),
	CONSTRAINT "vehicles_year_check" CHECK ("year" BETWEEN 1980 AND 2100),
	CONSTRAINT "vehicles_brand_check" CHECK (length(trim("brand")) > 0),
	CONSTRAINT "vehicles_model_check" CHECK (length(trim("model")) > 0),
	CONSTRAINT "vehicles_plate_check" CHECK (length(trim("license_plate")) > 0),
	CONSTRAINT "vehicles_category_id_vehicle_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "vehicle_categories"("id") ON UPDATE cascade ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_license_plate_unique" ON "vehicles" ("license_plate");
--> statement-breakpoint
CREATE INDEX "vehicles_status_idx" ON "vehicles" ("status");
--> statement-breakpoint
CREATE INDEX "vehicles_category_idx" ON "vehicles" ("category_id");
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"total_cost" integer NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "reservations_status_check" CHECK ("status" IN ('PENDING', 'APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
	CONSTRAINT "reservations_dates_check" CHECK ("start_date" < "end_date"),
	CONSTRAINT "reservations_total_cost_check" CHECK ("total_cost" > 0),
	CONSTRAINT "reservations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON UPDATE cascade ON DELETE restrict,
	CONSTRAINT "reservations_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON UPDATE cascade ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX "reservations_user_idx" ON "reservations" ("user_id");
--> statement-breakpoint
CREATE INDEX "reservations_vehicle_dates_idx" ON "reservations" ("vehicle_id","start_date","end_date");
--> statement-breakpoint
CREATE INDEX "reservations_status_idx" ON "reservations" ("status");
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" text PRIMARY KEY NOT NULL,
	"reservation_id" text NOT NULL,
	"driver_license_base64" text NOT NULL,
	"signature_base64" text NOT NULL,
	"pdf_url" text NOT NULL,
	"signed_at" text NOT NULL,
	CONSTRAINT "contracts_license_check" CHECK (length("driver_license_base64") > 0),
	CONSTRAINT "contracts_signature_check" CHECK (length("signature_base64") > 0),
	CONSTRAINT "contracts_pdf_url_check" CHECK (length("pdf_url") > 0),
	CONSTRAINT "contracts_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON UPDATE cascade ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_reservation_id_unique" ON "contracts" ("reservation_id");
