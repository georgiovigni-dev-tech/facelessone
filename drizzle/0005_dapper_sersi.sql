CREATE TABLE "suppressions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_anonyme" text NOT NULL,
	"par" text NOT NULL,
	"nb_projets" integer DEFAULT 0 NOT NULL,
	"nb_videos" integer DEFAULT 0 NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
