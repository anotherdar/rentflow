ALTER TABLE "agencies" ADD COLUMN "plan" text DEFAULT 'FREE' NOT NULL;
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "billing_cycle" text;
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "plan_ends_at" text;
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "vehicle_cap" integer;
--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_plan_check" CHECK ("plan" IN ('FREE', 'FLEET', 'PLUS'));
--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_billing_cycle_check" CHECK ("billing_cycle" IS NULL OR "billing_cycle" IN ('MONTHLY', 'SEMIANNUAL', 'YEARLY'));
--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_vehicle_cap_check" CHECK ("vehicle_cap" IS NULL OR "vehicle_cap" > 100);
--> statement-breakpoint
CREATE TABLE "agency_payments" (
	"id" text PRIMARY KEY NOT NULL,
	"agency_id" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text DEFAULT 'DOP' NOT NULL,
	"kind" text NOT NULL,
	"paid_at" text NOT NULL,
	"used_at" text,
	"recorded_by" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "agency_payments_amount_check" CHECK ("amount_cents" > 0),
	CONSTRAINT "agency_payments_currency_check" CHECK ("currency" = 'DOP'),
	CONSTRAINT "agency_payments_kind_check" CHECK ("kind" IN ('PLAN', 'BOOST', 'CAMPAIGN', 'LATE_FEE'))
);
--> statement-breakpoint
CREATE TABLE "vehicle_boosts" (
	"id" text PRIMARY KEY NOT NULL,
	"agency_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"payment_id" text NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "vehicle_boosts_dates_check" CHECK ("ends_at" > "starts_at")
);
--> statement-breakpoint
CREATE TABLE "vehicle_deals" (
	"id" text PRIMARY KEY NOT NULL,
	"agency_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"percent_off" integer NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "vehicle_deals_percent_check" CHECK ("percent_off" BETWEEN 1 AND 90),
	CONSTRAINT "vehicle_deals_dates_check" CHECK ("ends_at" > "starts_at")
);
--> statement-breakpoint
CREATE TABLE "agency_campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"agency_id" text NOT NULL,
	"payment_id" text NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "agency_campaigns_dates_check" CHECK ("ends_at" > "starts_at")
);
--> statement-breakpoint
ALTER TABLE "agency_payments" ADD CONSTRAINT "agency_payments_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "agency_payments" ADD CONSTRAINT "agency_payments_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "vehicle_boosts" ADD CONSTRAINT "vehicle_boosts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "vehicle_boosts" ADD CONSTRAINT "vehicle_boosts_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "vehicle_boosts" ADD CONSTRAINT "vehicle_boosts_payment_id_agency_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "agency_payments"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "vehicle_deals" ADD CONSTRAINT "vehicle_deals_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "vehicle_deals" ADD CONSTRAINT "vehicle_deals_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "agency_campaigns" ADD CONSTRAINT "agency_campaigns_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "agency_campaigns" ADD CONSTRAINT "agency_campaigns_payment_id_agency_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "agency_payments"("id") ON UPDATE cascade ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "agency_payments_agency_idx" ON "agency_payments" ("agency_id");
--> statement-breakpoint
CREATE INDEX "vehicle_boosts_agency_idx" ON "vehicle_boosts" ("agency_id");
--> statement-breakpoint
CREATE INDEX "vehicle_boosts_vehicle_idx" ON "vehicle_boosts" ("vehicle_id");
--> statement-breakpoint
CREATE INDEX "vehicle_deals_agency_idx" ON "vehicle_deals" ("agency_id");
--> statement-breakpoint
CREATE INDEX "vehicle_deals_vehicle_idx" ON "vehicle_deals" ("vehicle_id");
--> statement-breakpoint
CREATE INDEX "agency_campaigns_agency_idx" ON "agency_campaigns" ("agency_id");
--> statement-breakpoint
ALTER TABLE "agency_payments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "vehicle_boosts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "vehicle_deals" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "agency_campaigns" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "deny_all" ON "agency_payments" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "vehicle_boosts" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "vehicle_deals" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "agency_campaigns" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'agency_payments',
    'vehicle_boosts',
    'vehicle_deals',
    'agency_campaigns'
  ]
  LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', tbl);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM authenticated', tbl);
    END IF;
  END LOOP;
END $$;
