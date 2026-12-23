ALTER TABLE "users" ADD COLUMN "privacy_accepted_at" text;
--> statement-breakpoint
ALTER TABLE "contracts" DROP CONSTRAINT "contracts_license_check";
--> statement-breakpoint
ALTER TABLE "contracts" DROP CONSTRAINT "contracts_signature_check";
--> statement-breakpoint
ALTER TABLE "contracts" DROP COLUMN "driver_license_base64";
--> statement-breakpoint
ALTER TABLE "contracts" DROP COLUMN "signature_base64";
