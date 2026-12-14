ALTER TABLE "comptes" ADD COLUMN "cle_api" text;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "cle_api_debut" text;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "cle_api_creee_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comptes" ADD CONSTRAINT "comptes_cle_api_unique" UNIQUE("cle_api");