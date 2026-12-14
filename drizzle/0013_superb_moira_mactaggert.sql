CREATE TABLE "accords_oauth" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compte_id" uuid NOT NULL,
	"client_oauth_id" uuid NOT NULL,
	"portees" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"accorde_le" timestamp with time zone DEFAULT now() NOT NULL,
	"retire_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "clients_oauth" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"nom" text NOT NULL,
	"redirections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"site_uri" text,
	"logo_uri" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clients_oauth_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "codes_oauth" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empreinte" text NOT NULL,
	"client_oauth_id" uuid NOT NULL,
	"compte_id" uuid NOT NULL,
	"redirection" text NOT NULL,
	"defi" text NOT NULL,
	"portees" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ressource" text,
	"expire_le" timestamp with time zone NOT NULL,
	"utilise_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "codes_oauth_empreinte_unique" UNIQUE("empreinte")
);
--> statement-breakpoint
CREATE TABLE "jetons_oauth" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empreinte" text NOT NULL,
	"genre" text NOT NULL,
	"client_oauth_id" uuid NOT NULL,
	"compte_id" uuid NOT NULL,
	"portees" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ressource" text,
	"expire_le" timestamp with time zone,
	"revoque_le" timestamp with time zone,
	"dernier_usage_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jetons_oauth_empreinte_unique" UNIQUE("empreinte")
);
--> statement-breakpoint
ALTER TABLE "accords_oauth" ADD CONSTRAINT "accords_oauth_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accords_oauth" ADD CONSTRAINT "accords_oauth_client_oauth_id_clients_oauth_id_fk" FOREIGN KEY ("client_oauth_id") REFERENCES "public"."clients_oauth"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "codes_oauth" ADD CONSTRAINT "codes_oauth_client_oauth_id_clients_oauth_id_fk" FOREIGN KEY ("client_oauth_id") REFERENCES "public"."clients_oauth"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "codes_oauth" ADD CONSTRAINT "codes_oauth_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jetons_oauth" ADD CONSTRAINT "jetons_oauth_client_oauth_id_clients_oauth_id_fk" FOREIGN KEY ("client_oauth_id") REFERENCES "public"."clients_oauth"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jetons_oauth" ADD CONSTRAINT "jetons_oauth_compte_id_comptes_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."comptes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "accords_compte_client" ON "accords_oauth" USING btree ("compte_id","client_oauth_id");--> statement-breakpoint
CREATE INDEX "codes_oauth_expire" ON "codes_oauth" USING btree ("expire_le");--> statement-breakpoint
CREATE INDEX "jetons_oauth_compte" ON "jetons_oauth" USING btree ("compte_id","cree_le");