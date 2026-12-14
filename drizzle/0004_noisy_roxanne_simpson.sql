CREATE TABLE "entrainements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lance_par_id" uuid,
	"type" text NOT NULL,
	"statut" text DEFAULT 'termine' NOT NULL,
	"nb_creations" integer DEFAULT 0 NOT NULL,
	"nb_comptes" integer DEFAULT 0 NOT NULL,
	"nb_formats" integer DEFAULT 0 NOT NULL,
	"fichier" text,
	"notes" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entrainements" ADD CONSTRAINT "entrainements_lance_par_id_comptes_id_fk" FOREIGN KEY ("lance_par_id") REFERENCES "public"."comptes"("id") ON DELETE set null ON UPDATE no action;