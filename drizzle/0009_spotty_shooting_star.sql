CREATE TABLE "echantillons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projet_id" uuid,
	"compte_anonyme" text NOT NULL,
	"empreinte" text NOT NULL,
	"statut" text DEFAULT 'a-examiner' NOT NULL,
	"raisons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"contenu" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"examine_par_id" uuid,
	"examine_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "echantillons" ADD CONSTRAINT "echantillons_projet_id_projets_id_fk" FOREIGN KEY ("projet_id") REFERENCES "public"."projets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "echantillons" ADD CONSTRAINT "echantillons_examine_par_id_comptes_id_fk" FOREIGN KEY ("examine_par_id") REFERENCES "public"."comptes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "echantillons_projet" ON "echantillons" USING btree ("projet_id");--> statement-breakpoint
CREATE INDEX "echantillons_statut" ON "echantillons" USING btree ("statut");--> statement-breakpoint
CREATE INDEX "echantillons_empreinte" ON "echantillons" USING btree ("empreinte");