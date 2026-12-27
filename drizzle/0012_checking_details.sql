CREATE TABLE "id_detail_events" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"account_id" text NOT NULL,
	"detail" text NOT NULL,
	"act" text NOT NULL,
	"done_by" text NOT NULL,
	"reason" text,
	"done_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_detail_events_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_detail_events_detail" CHECK ("id_detail_events"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address')),
	CONSTRAINT "id_detail_events_act" CHECK ("id_detail_events"."act" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused', 'locked', 'unlocked')),
	CONSTRAINT "id_detail_events_reason" CHECK ("id_detail_events"."reason" is null or "id_detail_events"."act" in ('turned_down', 'refused', 'unlocked'))
);
--> statement-breakpoint
CREATE TABLE "id_detail_locks" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"account_id" text NOT NULL,
	"detail" text NOT NULL,
	"locked_by" text NOT NULL,
	"locked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_detail_locks_tenant_account_id_detail_pk" PRIMARY KEY("tenant","account_id","detail"),
	CONSTRAINT "id_detail_locks_id" UNIQUE("tenant","id"),
	CONSTRAINT "id_detail_locks_detail" CHECK ("id_detail_locks"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address'))
);
--> statement-breakpoint
CREATE TABLE "id_detail_requests" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"account_id" text NOT NULL,
	"detail" text NOT NULL,
	"kind" text NOT NULL,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text,
	"street_address" text,
	"locality" text,
	"region" text,
	"postal_code" text,
	"country" text,
	"decided_at" timestamp with time zone,
	"decided_by" text,
	"outcome" text,
	CONSTRAINT "id_detail_requests_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_detail_requests_detail" UNIQUE("tenant","account_id","detail"),
	CONSTRAINT "id_detail_requests_of" CHECK ("id_detail_requests"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address')),
	CONSTRAINT "id_detail_requests_kind" CHECK ("id_detail_requests"."kind" in ('check', 'change')),
	CONSTRAINT "id_detail_requests_outcome" CHECK ("id_detail_requests"."outcome" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused')),
	CONSTRAINT "id_detail_requests_decided" CHECK (num_nonnulls("id_detail_requests"."decided_at", "id_detail_requests"."decided_by", "id_detail_requests"."outcome") in (0, 3)),
	CONSTRAINT "id_detail_requests_proposed" CHECK (("id_detail_requests"."kind" = 'change' and "id_detail_requests"."decided_at" is null) or num_nonnulls("id_detail_requests"."name", "id_detail_requests"."street_address", "id_detail_requests"."locality", "id_detail_requests"."region", "id_detail_requests"."postal_code", "id_detail_requests"."country") = 0)
);
--> statement-breakpoint
ALTER TABLE "id_verifications" DROP CONSTRAINT "id_verifications_detail";--> statement-breakpoint
ALTER TABLE "id_verifications" DROP CONSTRAINT "id_verifications_method";--> statement-breakpoint
ALTER TABLE "id_verifications" ADD COLUMN "method_said" text;--> statement-breakpoint
ALTER TABLE "id_detail_events" ADD CONSTRAINT "id_detail_events_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_detail_locks" ADD CONSTRAINT "id_detail_locks_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_detail_requests" ADD CONSTRAINT "id_detail_requests_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_detail_events_account" ON "id_detail_events" USING btree ("tenant","account_id","done_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_detail_locks_since" ON "id_detail_locks" USING btree ("tenant","locked_at","id");--> statement-breakpoint
CREATE INDEX "id_detail_requests_waiting" ON "id_detail_requests" USING btree ("tenant","asked_at","id") WHERE "id_detail_requests"."decided_at" is null;--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_method_said" CHECK ("id_verifications"."method_said" is null or "id_verifications"."method" = 'other');--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_detail" CHECK ("id_verifications"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address'));--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_method" CHECK ("id_verifications"."method" in ('letter', 'official_mail', 'identity_document', 'voided_check', 'payment', 'in_use', 'in_person', 'other'));