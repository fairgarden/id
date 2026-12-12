CREATE TABLE "id_email_verifications" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"account_id" text NOT NULL,
	"email" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_email_verifications_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "gender" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "pronouns" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "locale" text;--> statement-breakpoint
ALTER TABLE "id_email_verifications" ADD CONSTRAINT "id_email_verifications_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_email_verifications_account" ON "id_email_verifications" USING btree ("tenant","account_id");--> statement-breakpoint
CREATE INDEX "id_email_verifications_email" ON "id_email_verifications" USING btree ("tenant",lower("email"),"created_at" DESC NULLS LAST);