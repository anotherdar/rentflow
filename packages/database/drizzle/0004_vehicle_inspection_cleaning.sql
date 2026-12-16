ALTER TABLE "vehicles" DROP CONSTRAINT "vehicles_status_check";
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_status_check" CHECK ("status" IN ('AVAILABLE', 'RENTED', 'INSPECTION', 'CLEANING', 'MAINTENANCE'));
