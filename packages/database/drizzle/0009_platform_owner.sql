ALTER TABLE "agencies" ADD COLUMN "status" text DEFAULT 'ACTIVE' NOT NULL;
--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED'));
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "suspended_at" text;
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_role_check";
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_agency_role_check";
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("role" IN ('OWNER', 'CLIENT', 'AGENCY', 'STAFF'));
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_agency_role_check" CHECK (("role" IN ('OWNER', 'CLIENT') AND "agency_id" IS NULL) OR ("role" = 'AGENCY' AND "agency_id" IS NOT NULL) OR ("role" = 'STAFF'));
