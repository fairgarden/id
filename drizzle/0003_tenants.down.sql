-- Undoes 0003_tenants.sql. Written by hand: drizzle-kit only generates forward
-- migrations. Every tenant's rows go first, as they went on the way up: once
-- the tenant is gone, two sites' rows could share an address or an ID that has
-- to be unique again. Like the way up, this is for starting over, not for
-- running the release before it on what is left.
TRUNCATE "id_passkeys", "id_accounts", "id_challenges", "id_email_codes", "id_oidc", "id_keys", "id_mock_messages", "id_policy_decisions";
--> statement-breakpoint
DROP TABLE "id_clients";
--> statement-breakpoint
DROP TABLE "id_tenants";
--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_account_fk";--> statement-breakpoint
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
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_challenges" DROP CONSTRAINT "id_challenges_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_email_codes" DROP CONSTRAINT "id_email_codes_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_keys" DROP CONSTRAINT "id_keys_tenant_kid_pk";--> statement-breakpoint
ALTER TABLE "id_mock_messages" DROP CONSTRAINT "id_mock_messages_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_oidc" DROP CONSTRAINT "id_oidc_tenant_type_id_pk";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_policy_decisions" DROP CONSTRAINT "id_policy_decisions_tenant_id_pk";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_challenges" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_email_codes" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_keys" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_mock_messages" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_oidc" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_policy_decisions" DROP COLUMN "tenant";--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_challenges" ADD CONSTRAINT "id_challenges_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_email_codes" ADD CONSTRAINT "id_email_codes_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_keys" ADD CONSTRAINT "id_keys_pkey" PRIMARY KEY("kid");--> statement-breakpoint
ALTER TABLE "id_mock_messages" ADD CONSTRAINT "id_mock_messages_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_oidc" ADD CONSTRAINT "id_oidc_type_id_pk" PRIMARY KEY("type","id");--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_policy_decisions" ADD CONSTRAINT "id_policy_decisions_pkey" PRIMARY KEY("id");--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_account_id_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."id_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "id_accounts_email" ON "id_accounts" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "id_email_codes_interaction" ON "id_email_codes" USING btree ("interaction_uid","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_email_codes_email" ON "id_email_codes" USING btree (lower("email"),"created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_keys_use" ON "id_keys" USING btree ("use","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_oidc_grant" ON "id_oidc" USING btree ("grant_id") WHERE "id_oidc"."grant_id" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_uid" ON "id_oidc" USING btree ("uid") WHERE "id_oidc"."uid" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_user_code" ON "id_oidc" USING btree ("user_code") WHERE "id_oidc"."user_code" is not null;--> statement-breakpoint
CREATE INDEX "id_oidc_grant_account" ON "id_oidc" USING btree (("payload" ->> 'accountId')) WHERE "id_oidc"."type" = 'Grant';--> statement-breakpoint
CREATE INDEX "id_passkeys_account" ON "id_passkeys" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "id_policy_decisions_subject" ON "id_policy_decisions" USING btree ("subject","decided_at" DESC NULLS LAST);
