ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "vehicle_categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "reservations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "contracts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "rental_terms" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "Anyone can read rental terms" ON "rental_terms";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "users";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "vehicle_categories";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "vehicles";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "reservations";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "contracts";
--> statement-breakpoint
DROP POLICY IF EXISTS "deny_all" ON "rental_terms";
--> statement-breakpoint
CREATE POLICY "deny_all" ON "users" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "vehicle_categories" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "vehicles" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "reservations" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "contracts" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
CREATE POLICY "deny_all" ON "rental_terms" FOR ALL USING (false) WITH CHECK (false);
--> statement-breakpoint
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'vehicle_categories',
    'vehicles',
    'reservations',
    'contracts',
    'rental_terms'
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
