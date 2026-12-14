ALTER TABLE "paiements" ADD COLUMN "fournisseur" text DEFAULT 'moneroo' NOT NULL;--> statement-breakpoint
ALTER TABLE "paiements" ADD COLUMN "fedapay_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "paiements_fedapay" ON "paiements" USING btree ("fedapay_id");