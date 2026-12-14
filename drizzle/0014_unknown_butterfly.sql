CREATE TABLE "reglages_plateforme" (
	"cle" text PRIMARY KEY NOT NULL,
	"valeur" text NOT NULL,
	"fin" text,
	"maj_par" uuid,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reglages_plateforme" ADD CONSTRAINT "reglages_plateforme_maj_par_comptes_id_fk" FOREIGN KEY ("maj_par") REFERENCES "public"."comptes"("id") ON DELETE set null ON UPDATE no action;