ALTER TABLE "comptes" ADD COLUMN "offre" text DEFAULT 'gratuit' NOT NULL;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "offre_fin" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "recharge_le" timestamp with time zone;