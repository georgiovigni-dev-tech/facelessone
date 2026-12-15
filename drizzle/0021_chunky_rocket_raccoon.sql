ALTER TABLE "projets" ADD COLUMN "voix" jsonb;--> statement-breakpoint
ALTER TABLE "rendus" ADD COLUMN "scene" jsonb;--> statement-breakpoint
ALTER TABLE "rendus" ADD COLUMN "methode" text;--> statement-breakpoint
ALTER TABLE "rendus" ADD COLUMN "morceaux" jsonb DEFAULT '[]'::jsonb NOT NULL;