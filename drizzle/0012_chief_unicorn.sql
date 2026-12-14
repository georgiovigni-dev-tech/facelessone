ALTER TABLE "comptes" ADD COLUMN "statut" text DEFAULT 'en-attente' NOT NULL;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "approuve_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "illimite" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Les comptes qui existaient déjà restent utilisables : seules les NOUVELLES inscriptions
-- arrivent en attente. Sans ça, le propriétaire du site serait enfermé dehors.
UPDATE "comptes" SET "statut" = 'actif', "approuve_le" = now() WHERE "statut" = 'en-attente';--> statement-breakpoint
-- Le super administrateur n'a pas de limite de crédits (la dépense reste comptée et visible).
UPDATE "comptes" SET "illimite" = true WHERE "role" = 'admin';
