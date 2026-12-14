CREATE TABLE "performances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"chaine_id" uuid NOT NULL,
	"projet_id" uuid,
	"titre" text NOT NULL,
	"notes" text,
	"dossier" text NOT NULL,
	"fichiers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"analyse" text,
	"analyse_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "performances" ADD CONSTRAINT "performances_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performances" ADD CONSTRAINT "performances_chaine_id_chaines_id_fk" FOREIGN KEY ("chaine_id") REFERENCES "public"."chaines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performances" ADD CONSTRAINT "performances_projet_id_projets_id_fk" FOREIGN KEY ("projet_id") REFERENCES "public"."projets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "performances_chaine" ON "performances" USING btree ("chaine_id","cree_le");