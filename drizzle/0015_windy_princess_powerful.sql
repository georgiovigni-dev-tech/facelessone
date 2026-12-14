CREATE TABLE "paiements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"offre" text NOT NULL,
	"periode" text NOT NULL,
	"montant" integer NOT NULL,
	"devise" text NOT NULL,
	"credits" integer NOT NULL,
	"statut" text DEFAULT 'en-attente' NOT NULL,
	"moneroo_id" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"paye_le" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paiements_compte" ON "paiements" USING btree ("compte_id","cree_le");--> statement-breakpoint
CREATE UNIQUE INDEX "paiements_moneroo" ON "paiements" USING btree ("moneroo_id");