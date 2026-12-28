CREATE TABLE "id_contact_uses" (
	"tenant" text NOT NULL,
	"account_id" text NOT NULL,
	"service" text NOT NULL,
	"detail" text NOT NULL,
	"last_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_contact_uses_tenant_account_id_service_detail_pk" PRIMARY KEY("tenant","account_id","service","detail"),
	CONSTRAINT "id_contact_uses_detail" CHECK ("id_contact_uses"."detail" in ('email', 'mailing_address', 'residential_address'))
);
--> statement-breakpoint
ALTER TABLE "id_contact_uses" ADD CONSTRAINT "id_contact_uses_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;