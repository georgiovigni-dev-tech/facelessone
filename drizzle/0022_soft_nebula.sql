CREATE TABLE "fiches_styles" (
	"slug" text PRIMARY KEY NOT NULL,
	"contenu" text NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
