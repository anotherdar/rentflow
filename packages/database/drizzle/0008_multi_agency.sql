CREATE TABLE "agencies" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"hours" text NOT NULL,
	"logo_url" text DEFAULT '' NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "agencies_name_check" CHECK (length(trim("name")) > 0 AND length("name") <= 120),
	CONSTRAINT "agencies_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("slug") BETWEEN 2 AND 80),
	CONSTRAINT "agencies_phone_check" CHECK (length(trim("phone")) > 0),
	CONSTRAINT "agencies_email_check" CHECK (length(trim("email")) > 0),
	CONSTRAINT "agencies_address_check" CHECK (length(trim("address")) > 0),
	CONSTRAINT "agencies_city_check" CHECK (length(trim("city")) > 0),
	CONSTRAINT "agencies_hours_check" CHECK (length(trim("hours")) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "agencies_name_lower_idx" ON "agencies" (lower("name"));
--> statement-breakpoint
CREATE UNIQUE INDEX "agencies_slug_idx" ON "agencies" ("slug");
--> statement-breakpoint
INSERT INTO "agencies" ("id", "name", "slug", "phone", "email", "address", "city", "hours", "logo_url", "created_at")
SELECT 'agency-rentflow', 'RentFlow', 'rentflow', '809-555-0100', 'office@rentflow.local', 'Calle Principal 1', 'Santo Domingo', 'Lunes a sábado 8:00-18:00', '', '2026-01-01T00:00:00.000Z'
WHERE EXISTS (SELECT 1 FROM "users")
	OR EXISTS (SELECT 1 FROM "vehicle_categories")
	OR EXISTS (SELECT 1 FROM "vehicles")
	OR EXISTS (SELECT 1 FROM "reservations")
	OR EXISTS (SELECT 1 FROM "contracts")
	OR EXISTS (SELECT 1 FROM "rental_terms");
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_role_check";
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "users" SET "role" = 'AGENCY', "agency_id" = 'agency-rentflow' WHERE "role" = 'ADMIN';
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "users_agency_idx" ON "users" ("agency_id");
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("role" IN ('CLIENT', 'AGENCY', 'STAFF'));
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_agency_role_check" CHECK (("role" = 'CLIENT' AND "agency_id" IS NULL) OR ("role" IN ('AGENCY', 'STAFF') AND "agency_id" IS NOT NULL));
--> statement-breakpoint
DROP INDEX "vehicle_categories_name_lower_idx";
--> statement-breakpoint
ALTER TABLE "vehicle_categories" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "vehicle_categories" SET "agency_id" = 'agency-rentflow' WHERE "agency_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "vehicle_categories" ALTER COLUMN "agency_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "vehicle_categories" ADD CONSTRAINT "vehicle_categories_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "vehicle_categories_agency_idx" ON "vehicle_categories" ("agency_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "vehicle_categories_agency_name_lower_idx" ON "vehicle_categories" ("agency_id", lower("name"));
--> statement-breakpoint
DROP INDEX "vehicles_license_plate_unique";
--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "vehicles" SET "agency_id" = 'agency-rentflow' WHERE "agency_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "vehicles" ALTER COLUMN "agency_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "vehicles_agency_idx" ON "vehicles" ("agency_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_agency_plate_idx" ON "vehicles" ("agency_id", "license_plate");
--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "reservations" SET "agency_id" = "vehicles"."agency_id" FROM "vehicles" WHERE "reservations"."vehicle_id" = "vehicles"."id";
--> statement-breakpoint
UPDATE "reservations" SET "agency_id" = 'agency-rentflow' WHERE "agency_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "agency_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "reservations_agency_idx" ON "reservations" ("agency_id");
--> statement-breakpoint
ALTER TABLE "contracts" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "contracts" SET "agency_id" = "reservations"."agency_id" FROM "reservations" WHERE "contracts"."reservation_id" = "reservations"."id";
--> statement-breakpoint
UPDATE "contracts" SET "agency_id" = 'agency-rentflow' WHERE "agency_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "contracts" ALTER COLUMN "agency_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "contracts_agency_idx" ON "contracts" ("agency_id");
--> statement-breakpoint
ALTER TABLE "rental_terms" ADD COLUMN "agency_id" text;
--> statement-breakpoint
UPDATE "rental_terms" SET "agency_id" = 'agency-rentflow' WHERE "agency_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "rental_terms" ALTER COLUMN "agency_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "rental_terms" ADD CONSTRAINT "rental_terms_agency_id_unique" UNIQUE ("agency_id");
--> statement-breakpoint
ALTER TABLE "rental_terms" ADD CONSTRAINT "rental_terms_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "agencies" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "agencies";
--> statement-breakpoint
CREATE POLICY "deny_all" ON "agencies" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['agencies']
  LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', tbl);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM authenticated', tbl);
    END IF;
  END LOOP;
END $$;
