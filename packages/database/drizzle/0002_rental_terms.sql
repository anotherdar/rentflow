CREATE TABLE "rental_terms" (
	"id" text PRIMARY KEY NOT NULL,
	"body" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "rental_terms_body_check" CHECK (length(trim("body")) > 0 AND length("body") <= 10000)
);
--> statement-breakpoint
INSERT INTO "rental_terms" ("id", "body", "updated_at") VALUES (
	'default',
	'Incluye kilometraje ilimitado, cobertura básica (deducible de $500) y asistencia en carretera para {{dates}}.' || chr(10) || chr(10) || 'Devuelve el vehículo con al menos 20% de batería para evitar un cargo de $25.',
	'2026-01-01T00:00:00.000Z'
);
