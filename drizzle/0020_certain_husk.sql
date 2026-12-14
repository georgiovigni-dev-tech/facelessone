ALTER TABLE "comptes" ADD COLUMN "profil" jsonb;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "bienvenue_le" timestamp with time zone;--> statement-breakpoint
-- Comptes existants : déjà passés, on ne leur montre pas le questionnaire.
UPDATE "comptes" SET "bienvenue_le" = now() WHERE "bienvenue_le" IS NULL;