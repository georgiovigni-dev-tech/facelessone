CREATE TABLE "pieces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"type" text NOT NULL,
	"description" text NOT NULL,
	"formats" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"styles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"url" text NOT NULL,
	"auteur_id" uuid,
	"utilisations" integer DEFAULT 0 NOT NULL,
	"statut" text DEFAULT 'active' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pieces" ADD CONSTRAINT "pieces_auteur_id_comptes_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."comptes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pieces_slug" ON "pieces" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "pieces_type" ON "pieces" USING btree ("type","statut");