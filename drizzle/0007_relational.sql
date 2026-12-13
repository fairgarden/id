CREATE TABLE "id_access_tokens" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"grant_id" text NOT NULL,
	"scopes" text[] NOT NULL,
	"session_uid" text,
	"expires_with_session" boolean DEFAULT false NOT NULL,
	"sid" text,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"jkt" text,
	"grant_types" text NOT NULL,
	CONSTRAINT "id_access_tokens_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_addresses" (
	"tenant" text NOT NULL,
	"account_id" text NOT NULL,
	"kind" text NOT NULL,
	"street_address" text,
	"locality" text,
	"region" text,
	"postal_code" text,
	"country" text,
	CONSTRAINT "id_addresses_tenant_account_id_kind_pk" PRIMARY KEY("tenant","account_id","kind"),
	CONSTRAINT "id_addresses_kind" CHECK ("id_addresses"."kind" in ('mailing', 'residential')),
	CONSTRAINT "id_addresses_something" CHECK (num_nonnulls("id_addresses"."street_address", "id_addresses"."locality", "id_addresses"."region", "id_addresses"."postal_code", "id_addresses"."country") > 0)
);
--> statement-breakpoint
CREATE TABLE "id_authorization_codes" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"grant_id" text NOT NULL,
	"scopes" text[] NOT NULL,
	"session_uid" text,
	"expires_with_session" boolean DEFAULT false NOT NULL,
	"sid" text,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"redirect_uri" text NOT NULL,
	"code_challenge" text NOT NULL,
	"nonce" text,
	"signed_in_at" timestamp with time zone,
	"amr" text[],
	"dpop_jkt" text,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "id_authorization_codes_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_client_claims" (
	"tenant" text NOT NULL,
	"scope" text NOT NULL,
	"claim" text NOT NULL,
	CONSTRAINT "id_client_claims_tenant_scope_claim_pk" PRIMARY KEY("tenant","scope","claim")
);
--> statement-breakpoint
CREATE TABLE "id_client_names" (
	"tenant" text NOT NULL,
	"client_id" text NOT NULL,
	"locale" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "id_client_names_tenant_client_id_locale_pk" PRIMARY KEY("tenant","client_id","locale")
);
--> statement-breakpoint
CREATE TABLE "id_client_scopes" (
	"tenant" text NOT NULL,
	"scope" text NOT NULL,
	"client_id" text NOT NULL,
	CONSTRAINT "id_client_scopes_tenant_scope_pk" PRIMARY KEY("tenant","scope")
);
--> statement-breakpoint
CREATE TABLE "id_client_uris" (
	"tenant" text NOT NULL,
	"client_id" text NOT NULL,
	"use" text NOT NULL,
	"uri" text NOT NULL,
	CONSTRAINT "id_client_uris_tenant_client_id_use_uri_pk" PRIMARY KEY("tenant","client_id","use","uri"),
	CONSTRAINT "id_client_uris_use" CHECK ("id_client_uris"."use" in ('sign-in', 'sign-out'))
);
--> statement-breakpoint
CREATE TABLE "id_grant_scopes" (
	"tenant" text NOT NULL,
	"grant_id" text NOT NULL,
	"scope" text NOT NULL,
	"granted" boolean NOT NULL,
	CONSTRAINT "id_grant_scopes_tenant_grant_id_scope_pk" PRIMARY KEY("tenant","grant_id","scope")
);
--> statement-breakpoint
CREATE TABLE "id_grants" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"account_id" text NOT NULL,
	"client_id" text NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_grants_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_interactions" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"state" jsonb NOT NULL,
	"session_account_id" text GENERATED ALWAYS AS ((state #>> '{session,accountId}')) STORED,
	"login_account_id" text GENERATED ALWAYS AS ((state #>> '{result,login,accountId}')) STORED,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_interactions_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_logos" (
	"tenant" text NOT NULL,
	"service" text,
	"light_file" text NOT NULL,
	"light_width" integer NOT NULL,
	"light_height" integer NOT NULL,
	"dark_file" text,
	"dark_width" integer,
	"dark_height" integer,
	CONSTRAINT "id_logos_service" UNIQUE NULLS NOT DISTINCT("tenant","service"),
	CONSTRAINT "id_logos_dark" CHECK (num_nulls("id_logos"."dark_file", "id_logos"."dark_width", "id_logos"."dark_height") in (0, 3))
);
--> statement-breakpoint
CREATE TABLE "id_operations" (
	"token" text PRIMARY KEY NOT NULL,
	"operation" text NOT NULL,
	"performed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "id_pushed_requests" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"request" text NOT NULL,
	"trusted" boolean NOT NULL,
	"dpop_jkt" text,
	"consumed_at" timestamp with time zone,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_pushed_requests_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_refresh_tokens" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"grant_id" text NOT NULL,
	"scopes" text[] NOT NULL,
	"session_uid" text,
	"expires_with_session" boolean DEFAULT false NOT NULL,
	"sid" text,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"jkt" text,
	"grant_types" text NOT NULL,
	"nonce" text,
	"signed_in_at" timestamp with time zone,
	"amr" text[],
	"first_issued_at" timestamp with time zone NOT NULL,
	"rotations" integer DEFAULT 0 NOT NULL,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "id_refresh_tokens_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_replays" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"issuer" text NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_replays_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
CREATE TABLE "id_sealed_keys" (
	"tenant" text NOT NULL,
	"kid" text NOT NULL,
	"use" text NOT NULL,
	"sealed" text NOT NULL,
	"sealed_with" text NOT NULL,
	"due" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_sealed_keys_tenant_kid_pk" PRIMARY KEY("tenant","kid"),
	CONSTRAINT "id_sealed_keys_use" CHECK ("id_sealed_keys"."use" in ('sig', 'cookie', 'client'))
);
--> statement-breakpoint
CREATE TABLE "id_session_clients" (
	"tenant" text NOT NULL,
	"session_id" text NOT NULL,
	"client_id" text NOT NULL,
	"sid" text,
	"grant_id" text,
	CONSTRAINT "id_session_clients_tenant_session_id_client_id_pk" PRIMARY KEY("tenant","session_id","client_id")
);
--> statement-breakpoint
CREATE TABLE "id_sessions" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"uid" text NOT NULL,
	"account_id" text,
	"signed_in_at" timestamp with time zone,
	"amr" text[],
	"transient" boolean DEFAULT false NOT NULL,
	"logout_secret" text,
	"logout_client_id" text,
	"logout_state" text,
	"logout_redirect_uri" text,
	"issued_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_sessions_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_sessions_uid" UNIQUE("tenant","uid")
);
--> statement-breakpoint
CREATE TABLE "id_tenant_names" (
	"tenant" text NOT NULL,
	"locale" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "id_tenant_names_tenant_locale_pk" PRIMARY KEY("tenant","locale")
);
--> statement-breakpoint
ALTER TABLE "id_clients" ALTER COLUMN "redirect_uris" SET DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "id_clients" ADD COLUMN "jwks_uri" text;--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD COLUMN "authenticator_transports" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "id_access_tokens" ADD CONSTRAINT "id_access_tokens_grant_fk" FOREIGN KEY ("tenant","grant_id") REFERENCES "public"."id_grants"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_addresses" ADD CONSTRAINT "id_addresses_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_authorization_codes" ADD CONSTRAINT "id_authorization_codes_grant_fk" FOREIGN KEY ("tenant","grant_id") REFERENCES "public"."id_grants"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_client_claims" ADD CONSTRAINT "id_client_claims_scope_fk" FOREIGN KEY ("tenant","scope") REFERENCES "public"."id_client_scopes"("tenant","scope") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_client_names" ADD CONSTRAINT "id_client_names_client_fk" FOREIGN KEY ("tenant","client_id") REFERENCES "public"."id_clients"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_client_scopes" ADD CONSTRAINT "id_client_scopes_client_fk" FOREIGN KEY ("tenant","client_id") REFERENCES "public"."id_clients"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_client_uris" ADD CONSTRAINT "id_client_uris_client_fk" FOREIGN KEY ("tenant","client_id") REFERENCES "public"."id_clients"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_grant_scopes" ADD CONSTRAINT "id_grant_scopes_grant_fk" FOREIGN KEY ("tenant","grant_id") REFERENCES "public"."id_grants"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_grants" ADD CONSTRAINT "id_grants_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_interactions" ADD CONSTRAINT "id_interactions_session_account_fk" FOREIGN KEY ("tenant","session_account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_interactions" ADD CONSTRAINT "id_interactions_login_account_fk" FOREIGN KEY ("tenant","login_account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_logos" ADD CONSTRAINT "id_logos_tenant_id_tenants_tenant_fk" FOREIGN KEY ("tenant") REFERENCES "public"."id_tenants"("tenant") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_refresh_tokens" ADD CONSTRAINT "id_refresh_tokens_grant_fk" FOREIGN KEY ("tenant","grant_id") REFERENCES "public"."id_grants"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_session_clients" ADD CONSTRAINT "id_session_clients_session_fk" FOREIGN KEY ("tenant","session_id") REFERENCES "public"."id_sessions"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_session_clients" ADD CONSTRAINT "id_session_clients_grant_fk" FOREIGN KEY ("tenant","grant_id") REFERENCES "public"."id_grants"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_sessions" ADD CONSTRAINT "id_sessions_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_tenant_names" ADD CONSTRAINT "id_tenant_names_tenant_id_tenants_tenant_fk" FOREIGN KEY ("tenant") REFERENCES "public"."id_tenants"("tenant") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_access_tokens_grant" ON "id_access_tokens" USING btree ("tenant","grant_id");--> statement-breakpoint
CREATE INDEX "id_access_tokens_expires" ON "id_access_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_authorization_codes_grant" ON "id_authorization_codes" USING btree ("tenant","grant_id");--> statement-breakpoint
CREATE INDEX "id_authorization_codes_expires" ON "id_authorization_codes" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_client_scopes_client" ON "id_client_scopes" USING btree ("tenant","client_id");--> statement-breakpoint
CREATE INDEX "id_grants_account" ON "id_grants" USING btree ("tenant","account_id","client_id","issued_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_grants_expires" ON "id_grants" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_interactions_session_account" ON "id_interactions" USING btree ("tenant","session_account_id");--> statement-breakpoint
CREATE INDEX "id_interactions_login_account" ON "id_interactions" USING btree ("tenant","login_account_id");--> statement-breakpoint
CREATE INDEX "id_interactions_expires" ON "id_interactions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_pushed_requests_expires" ON "id_pushed_requests" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_refresh_tokens_grant" ON "id_refresh_tokens" USING btree ("tenant","grant_id");--> statement-breakpoint
CREATE INDEX "id_refresh_tokens_expires" ON "id_refresh_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_replays_expires" ON "id_replays" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "id_sealed_keys_use" ON "id_sealed_keys" USING btree ("tenant","use","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_sealed_keys_sealed_with" ON "id_sealed_keys" USING btree ("sealed_with");--> statement-breakpoint
CREATE INDEX "id_session_clients_grant" ON "id_session_clients" USING btree ("tenant","grant_id");--> statement-breakpoint
CREATE INDEX "id_sessions_account" ON "id_sessions" USING btree ("tenant","account_id");--> statement-breakpoint
CREATE INDEX "id_sessions_expires" ON "id_sessions" USING btree ("expires_at");--> statement-breakpoint
-- Everything from here to the last constraints is written by hand: what the
-- JSON held, as rows. The JSON stays for the release before this one, which
-- still reads it if it is rolled back to, and the release after drops it.
-- Sessions, codes, tokens and keys are not copied: everyone signs in again,
-- once, and each site signs with new keys, encrypted as the old ones were not.
INSERT INTO "id_addresses" ("tenant", "account_id", "kind", "street_address", "locality", "region", "postal_code", "country")
SELECT a."tenant", a."id", kept."kind", part."street_address", part."locality", part."region", part."postal_code", part."country"
FROM "id_accounts" a
CROSS JOIN LATERAL (VALUES ('mailing', a."address"), ('residential', a."residential_address")) AS kept ("kind", "address")
CROSS JOIN LATERAL (SELECT
	nullif(kept."address" ->> 'street_address', '') AS "street_address",
	nullif(kept."address" ->> 'locality', '') AS "locality",
	nullif(kept."address" ->> 'region', '') AS "region",
	nullif(kept."address" ->> 'postal_code', '') AS "postal_code",
	nullif(kept."address" ->> 'country', '') AS "country") AS part
WHERE num_nonnulls(part."street_address", part."locality", part."region", part."postal_code", part."country") > 0;--> statement-breakpoint
UPDATE "id_passkeys" SET "authenticator_transports" = ARRAY(
	SELECT hint FROM jsonb_array_elements_text("transports") AS hint
	WHERE hint IN ('ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb')
);--> statement-breakpoint
INSERT INTO "id_grants" ("tenant", "id", "account_id", "client_id", "issued_at", "expires_at")
SELECT o."tenant", o."id", o."payload" ->> 'accountId', o."payload" ->> 'clientId', to_timestamp((o."payload" ->> 'iat')::bigint), o."expires_at"
FROM "id_oidc" o
JOIN "id_accounts" a ON a."tenant" = o."tenant" AND a."id" = o."payload" ->> 'accountId'
WHERE o."type" = 'Grant' AND o."expires_at" > now() AND o."payload" ? 'clientId' AND o."payload" ? 'iat';--> statement-breakpoint
-- A scope both granted once and refused since is refused, all but `openid`.
INSERT INTO "id_grant_scopes" ("tenant", "grant_id", "scope", "granted")
SELECT g."tenant", g."id", answer."scope", CASE WHEN answer."scope" = 'openid' THEN bool_or(answer."granted") ELSE bool_and(answer."granted") END
FROM "id_grants" g
JOIN "id_oidc" o ON o."tenant" = g."tenant" AND o."type" = 'Grant' AND o."id" = g."id"
CROSS JOIN LATERAL (
	SELECT unnest(string_to_array(o."payload" #>> '{openid,scope}', ' ')), true
	UNION ALL
	SELECT unnest(string_to_array(o."payload" #>> '{rejected,openid,scope}', ' ')), false
) AS answer ("scope", "granted")
WHERE answer."scope" <> ''
GROUP BY g."tenant", g."id", answer."scope";--> statement-breakpoint
INSERT INTO "id_tenant_names" ("tenant", "locale", "name")
SELECT t."tenant", called."key", called."value" FROM "id_tenants" t CROSS JOIN LATERAL jsonb_each_text(t."names") AS called WHERE called."value" <> '';--> statement-breakpoint
INSERT INTO "id_logos" ("tenant", "service", "light_file", "light_width", "light_height", "dark_file", "dark_width", "dark_height")
SELECT t."tenant", shown."service",
	shown."logo" #>> '{light,file}', (shown."logo" #>> '{light,width}')::numeric, (shown."logo" #>> '{light,height}')::numeric,
	shown."logo" #>> '{dark,file}', (shown."logo" #>> '{dark,width}')::numeric, (shown."logo" #>> '{dark,height}')::numeric
FROM "id_tenants" t
CROSS JOIN LATERAL (
	SELECT NULL::text, t."logos" -> 'site'
	UNION ALL
	SELECT "key", "value" FROM jsonb_each(coalesce(t."logos" -> 'services', '{}'))
) AS shown ("service", "logo")
WHERE shown."logo" #>> '{light,file}' IS NOT NULL;--> statement-breakpoint
INSERT INTO "id_client_names" ("tenant", "client_id", "locale", "name")
SELECT c."tenant", c."id", called."key", called."value" FROM "id_clients" c CROSS JOIN LATERAL jsonb_each_text(c."names") AS called WHERE called."value" <> '';--> statement-breakpoint
INSERT INTO "id_client_uris" ("tenant", "client_id", "use", "uri")
SELECT c."tenant", c."id", 'sign-in', uri FROM "id_clients" c CROSS JOIN LATERAL jsonb_array_elements_text(c."redirect_uris") AS uri
UNION
SELECT c."tenant", c."id", 'sign-out', uri FROM "id_clients" c CROSS JOIN LATERAL jsonb_array_elements_text(c."post_logout_redirect_uris") AS uri;--> statement-breakpoint
INSERT INTO "id_client_scopes" ("tenant", "scope", "client_id")
SELECT c."tenant", scope, c."id" FROM "id_clients" c CROSS JOIN LATERAL jsonb_object_keys(c."claims") AS scope;--> statement-breakpoint
INSERT INTO "id_client_claims" ("tenant", "scope", "claim")
SELECT DISTINCT c."tenant", supplied."key", claim FROM "id_clients" c
CROSS JOIN LATERAL jsonb_each(c."claims") AS supplied
CROSS JOIN LATERAL jsonb_array_elements_text(supplied."value") AS claim;--> statement-breakpoint
-- Where a service publishes its keys unless it is enrolled with somewhere else.
UPDATE "id_clients" SET "jwks_uri" = "url" || '/auth/jwks' WHERE "url" IS NOT NULL;--> statement-breakpoint
UPDATE "id_accounts" SET "gender" = 'other' WHERE "gender" NOT IN ('male', 'female', 'other');--> statement-breakpoint
UPDATE "id_accounts" SET "pronouns" = NULL WHERE "pronouns" IS NOT NULL AND "gender" IS DISTINCT FROM 'other';--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_gender" CHECK ("id_accounts"."gender" in ('male', 'female', 'other'));--> statement-breakpoint
ALTER TABLE "id_accounts" ADD CONSTRAINT "id_accounts_pronouns" CHECK ("id_accounts"."pronouns" is null or "id_accounts"."gender" is not distinct from 'other');--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_device_type" CHECK ("id_passkeys"."device_type" in ('singleDevice', 'multiDevice'));--> statement-breakpoint
ALTER TABLE "id_passkeys" ADD CONSTRAINT "id_passkeys_transports" CHECK ("id_passkeys"."authenticator_transports" <@ array['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb']::text[]);
