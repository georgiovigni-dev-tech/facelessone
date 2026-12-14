ALTER TABLE "comptes" ALTER COLUMN "mot_de_passe" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "clerk_id" text;--> statement-breakpoint
ALTER TABLE "comptes" ADD CONSTRAINT "comptes_clerk_id_unique" UNIQUE("clerk_id");