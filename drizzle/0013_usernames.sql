CREATE TABLE "id_username_digests" (
	"tenant" text NOT NULL,
	"digest" text NOT NULL,
	CONSTRAINT "id_username_digests_tenant_digest_pk" PRIMARY KEY("tenant","digest")
);
--> statement-breakpoint
CREATE TABLE "id_username_keys" (
	"tenant" text PRIMARY KEY NOT NULL,
	"sealed" text NOT NULL,
	"sealed_with" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "id_usernames" (
	"tenant" text NOT NULL,
	"username" text NOT NULL,
	"account_id" text NOT NULL,
	"instead_of" text,
	CONSTRAINT "id_usernames_tenant_username_pk" PRIMARY KEY("tenant","username"),
	CONSTRAINT "id_usernames_instead_of" UNIQUE("tenant","account_id","instead_of")
);
--> statement-breakpoint
ALTER TABLE "id_detail_events" DROP CONSTRAINT "id_detail_events_detail";--> statement-breakpoint
ALTER TABLE "id_detail_events" DROP CONSTRAINT "id_detail_events_act";--> statement-breakpoint
ALTER TABLE "id_detail_requests" DROP CONSTRAINT "id_detail_requests_of";--> statement-breakpoint
ALTER TABLE "id_detail_requests" DROP CONSTRAINT "id_detail_requests_outcome";--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "joining_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "username_agreed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "username_taken" text;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "username_tries" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "username_tries_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "id_detail_locks" ADD COLUMN "on_name_tag" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "id_usernames" ADD CONSTRAINT "id_usernames_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_username_keys_sealed_with" ON "id_username_keys" USING btree ("sealed_with");--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_username" UNIQUE("tenant","username");--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_username_taken" CHECK ("id_accounts"."username" is null or "id_accounts"."username_taken" is null);--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_username_agreed" CHECK ("id_accounts"."username" is not null or "id_accounts"."username_agreed_at" is null);--> statement-breakpoint
ALTER TABLE "id_detail_events" ADD CONSTRAINT "id_detail_events_detail" CHECK ("id_detail_events"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address', 'username'));--> statement-breakpoint
ALTER TABLE "id_detail_events" ADD CONSTRAINT "id_detail_events_act" CHECK ("id_detail_events"."act" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused', 'given', 'locked', 'unlocked'));--> statement-breakpoint
ALTER TABLE "id_detail_requests" ADD CONSTRAINT "id_detail_requests_of" CHECK ("id_detail_requests"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address', 'username'));--> statement-breakpoint
ALTER TABLE "id_detail_requests" ADD CONSTRAINT "id_detail_requests_outcome" CHECK ("id_detail_requests"."outcome" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused', 'given'));