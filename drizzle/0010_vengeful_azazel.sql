CREATE TABLE "rendus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"projet_id" uuid,
	"format_id" uuid,
	"canal" text DEFAULT 'worker' NOT NULL,
	"statut" text DEFAULT 'en-attente' NOT NULL,
	"demande" text,
	"etape" text,
	"progression" integer DEFAULT 0 NOT NULL,
	"journal" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"apercus" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"video_id" uuid,
	"modele" text,
	"jetons" integer,
	"cout_estime" real,
	"erreur" text,
	"tentatives" integer DEFAULT 0 NOT NULL,
	"pris_par" text,
	"pris_le" timestamp with time zone,
	"demarre_le" timestamp with time zone,
	"fini_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rendus" ADD CONSTRAINT "rendus_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rendus" ADD CONSTRAINT "rendus_projet_id_projets_id_fk" FOREIGN KEY ("projet_id") REFERENCES "public"."projets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rendus" ADD CONSTRAINT "rendus_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rendus" ADD CONSTRAINT "rendus_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rendus_compte" ON "rendus" USING btree ("compte_id","cree_le");--> statement-breakpoint
CREATE INDEX "rendus_file" ON "rendus" USING btree ("statut","cree_le");