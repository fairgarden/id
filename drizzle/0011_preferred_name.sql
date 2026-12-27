CREATE TABLE "id_verifications" (
	"tenant" text NOT NULL,
	"account_id" text NOT NULL,
	"detail" text NOT NULL,
	"method" text NOT NULL,
	"verified_by" text NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"digest" text NOT NULL,
	"sealed_with" text NOT NULL,
	CONSTRAINT "id_verifications_tenant_account_id_detail_pk" PRIMARY KEY("tenant","account_id","detail"),
	CONSTRAINT "id_verifications_detail" CHECK ("id_verifications"."detail" in ('legal_name', 'mailing_address', 'residential_address')),
	CONSTRAINT "id_verifications_method" CHECK ("id_verifications"."method" in ('letter', 'identity_document', 'voided_check', 'payment', 'other'))
);
--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "legal_name" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "preferred_name" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "passed_on_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_verifications_sealed_with" ON "id_verifications" USING btree ("sealed_with");--> statement-breakpoint
-- The one name there was is the legal one from now on. "name" stays, as what
-- somebody is shown by, for the release before this one to go on with.
UPDATE "id_accounts" SET "legal_name" = "name" WHERE "name" IS NOT NULL;
