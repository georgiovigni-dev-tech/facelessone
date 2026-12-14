CREATE TABLE "chaines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"lettre" text,
	"accroche" text,
	"youtube" text,
	"couleurs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"dossier_references" text,
	"regles" text,
	"exemple" text,
	"image" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comptes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"nom" text NOT NULL,
	"mot_de_passe" text NOT NULL,
	"role" text DEFAULT 'membre' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comptes_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "formats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chaine_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"accroche" text,
	"technique" text,
	"type" text,
	"etiquette" text,
	"couleur" text,
	"image" text,
	"regles" text,
	"etapes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"options" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"chaine_id" uuid,
	"format_id" uuid,
	"dossier" text NOT NULL,
	"titre" text NOT NULL,
	"notes" text,
	"reglages" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"etapes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"statut" text DEFAULT 'en-cours' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"projet_id" uuid,
	"fichier" text NOT NULL,
	"titre" text NOT NULL,
	"duree_s" real,
	"largeur" integer,
	"hauteur" integer,
	"taille" bigint,
	"url" text,
	"statut" text DEFAULT 'montee' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chaines" ADD CONSTRAINT "chaines_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "formats" ADD CONSTRAINT "formats_chaine_id_chaines_id_fk" FOREIGN KEY ("chaine_id") REFERENCES "public"."chaines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projets" ADD CONSTRAINT "projets_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projets" ADD CONSTRAINT "projets_chaine_id_chaines_id_fk" FOREIGN KEY ("chaine_id") REFERENCES "public"."chaines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projets" ADD CONSTRAINT "projets_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_projet_id_projets_id_fk" FOREIGN KEY ("projet_id") REFERENCES "public"."projets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chaines_compte_slug" ON "chaines" USING btree ("compte_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "formats_chaine_slug" ON "formats" USING btree ("chaine_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "projets_compte_dossier" ON "projets" USING btree ("compte_id","dossier");--> statement-breakpoint
CREATE INDEX "projets_chaine" ON "projets" USING btree ("chaine_id");--> statement-breakpoint
CREATE UNIQUE INDEX "videos_compte_fichier" ON "videos" USING btree ("compte_id","fichier");