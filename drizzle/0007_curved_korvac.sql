ALTER TABLE "chaines" ADD COLUMN "reseaux" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "performances" ADD COLUMN "plateforme" text DEFAULT 'youtube' NOT NULL;