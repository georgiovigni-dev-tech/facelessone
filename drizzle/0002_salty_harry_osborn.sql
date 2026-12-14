CREATE TABLE "journal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"projet_id" uuid,
	"type" text NOT NULL,
	"source" text DEFAULT 'studio' NOT NULL,
	"donnees" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "partage_apprentissage" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "partage_apprentissage_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "journal" ADD CONSTRAINT "journal_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal" ADD CONSTRAINT "journal_projet_id_projets_id_fk" FOREIGN KEY ("projet_id") REFERENCES "public"."projets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journal_compte" ON "journal" USING btree ("compte_id","cree_le");--> statement-breakpoint
CREATE INDEX "journal_type" ON "journal" USING btree ("type");