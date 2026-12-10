-- Every row now belongs to a tenant: the hostname of the site it was made on.
-- Rows made before this have none, and no value would be right for every
-- distribution that runs this migration, so they go: every account, passkey,
-- session, grant, signing key and logged decision starts again. The release
-- before this one cannot run against what is left (its inserts name no tenant),
-- so rolling a deployment back past this migration is not supported.
TRUNCATE "id_passkeys", "id_accounts", "id_challenges", "id_email_codes", "id_oidc", "id_keys", "id_mock_messages", "id_policy_decisions";
--> statement-breakpoint
CREATE TABLE "id_clients" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"url" text,
	"secret_hashes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"redirect_uris" jsonb NOT NULL,
	"post_logout_redirect_uris" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"claims" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"claims_endpoint" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_clients_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_tenants" (
	"tenant" text PRIMARY KEY NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_account_id_id_accounts_id_fk";--> statement-breakpoint
DROP INDEX "id_accounts_email";--> statement-breakpoint
DROP INDEX "id_email_codes_interaction";--> statement-breakpoint
DROP INDEX "id_email_codes_email";--> statement-breakpoint
DROP INDEX "id_keys_use";--> statement-breakpoint
DROP INDEX "id_oidc_grant";--> statement-breakpoint
DROP INDEX "id_oidc_uid";--> statement-breakpoint
DROP INDEX "id_oidc_user_code";--> statement-breakpoint
DROP INDEX "id_oidc_grant_account";--> statement-breakpoint
DROP INDEX "id_passkeys_account";--> statement-breakpoint
DROP INDEX "id_policy_decisions_subject";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_pkey";--> statement-breakpoint
ALTER TABLE "id_challenges" DROP CONSTRAINT "id_challenges_pkey";--> statement-breakpoint
ALTER TABLE "id_email_codes" DROP CONSTRAINT "id_email_codes_pkey";--> statement-breakpoint
ALTER TABLE "id_keys" DROP CONSTRAINT "id_keys_pkey";--> statement-breakpoint
ALTER TABLE "id_mock_messages" DROP CONSTRAINT "id_mock_messages_pkey";--> statement-breakpoint
ALTER TABLE "id_oidc" DROP CONSTRAINT "id_oidc_type_id_pk";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_pkey";--> statement-breakpoint
ALTER TABLE "id_policy_decisions" DROP CONSTRAINT "id_policy_decisions_pkey";--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_challenges" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_email_codes" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_keys" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_mock_messages" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_oidc" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_policy_decisions" ADD COLUMN "tenant" text NOT NULL;--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_challenges" ADD CONSTRAINT "id_challenges_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_email_codes" ADD CONSTRAINT "id_email_codes_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_keys" ADD CONSTRAINT "id_keys_tenant_kid_pk" PRIMARY KEY("tenant","kid");--> statement-breakpoint
ALTER TABLE "id_mock_messages" ADD CONSTRAINT "id_mock_messages_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_oidc" ADD CONSTRAINT "id_oidc_tenant_type_id_pk" PRIMARY KEY("tenant","type","id");--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_policy_decisions" ADD CONSTRAINT "id_policy_decisions_tenant_id_pk" PRIMARY KEY("tenant","id");--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "id_accounts_email" ON "id_accounts" USING btree ("tenant",lower("email"));--> statement-breakpoint
CREATE INDEX "id_email_codes_interaction" ON "id_email_codes" USING btree ("tenant","interaction_uid","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_email_codes_email" ON "id_email_codes" USING btree ("tenant",lower("email"),"created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_keys_use" ON "id_keys" USING btree ("tenant","use","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_oidc_grant" ON "id_oidc" USING btree ("tenant","grant_id") WHERE "id_oidc"."grant_id" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_uid" ON "id_oidc" USING btree ("tenant","uid") WHERE "id_oidc"."uid" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_user_code" ON "id_oidc" USING btree ("tenant","user_code") WHERE "id_oidc"."user_code" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_grant_account" ON "id_oidc" USING btree ("tenant",("payload" ->> 'accountId')) WHERE "id_oidc"."type" = 'Grant';--> statement-breakpoint
CREATE INDEX "id_passkeys_account" ON "id_passkeys" USING btree ("tenant","account_id");--> statement-breakpoint
CREATE INDEX "id_policy_decisions_subject" ON "id_policy_decisions" USING btree ("tenant","subject","decided_at" DESC NULLS LAST);
