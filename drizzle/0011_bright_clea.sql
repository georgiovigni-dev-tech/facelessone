CREATE TABLE "mouvements_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"variation" integer NOT NULL,
	"solde" integer NOT NULL,
	"motif" text NOT NULL,
	"detail" text,
	"rendu_id" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "jeton_mcp" text;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "jeton_mcp_cree_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comptes" ADD COLUMN "credits" integer DEFAULT 300 NOT NULL;--> statement-breakpoint
ALTER TABLE "mouvements_credits" ADD CONSTRAINT "mouvements_credits_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mouvements_credits" ADD CONSTRAINT "mouvements_credits_rendu_id_rendus_id_fk" FOREIGN KEY ("rendu_id") REFERENCES "public"."rendus"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mouvements_compte" ON "mouvements_credits" USING btree ("compte_id","cree_le");--> statement-breakpoint
ALTER TABLE "comptes" ADD CONSTRAINT "comptes_jeton_mcp_unique" UNIQUE("jeton_mcp");