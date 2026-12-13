-- Undoes 0007_relational.sql: what it made rows of goes back into the JSON the
-- release before reads, as it is now. Everyone signs in again, and that
-- release signs with the keys it had, which were left where they were.
UPDATE "id_accounts" a SET
	"address" = (SELECT part."claim" FROM "id_addresses" d CROSS JOIN LATERAL (SELECT jsonb_strip_nulls(jsonb_build_object(
		'street_address', d."street_address", 'locality', d."locality", 'region', d."region", 'postal_code', d."postal_code", 'country', d."country",
		'formatted', concat_ws(E'\n', d."street_address", nullif(concat_ws(' ', d."locality", d."region", d."postal_code"), ''), d."country"))) AS "claim") AS part
		WHERE d."tenant" = a."tenant" AND d."account_id" = a."id" AND d."kind" = 'mailing'),
	"residential_address" = (SELECT part."claim" FROM "id_addresses" d CROSS JOIN LATERAL (SELECT jsonb_strip_nulls(jsonb_build_object(
		'street_address', d."street_address", 'locality', d."locality", 'region', d."region", 'postal_code', d."postal_code", 'country', d."country",
		'formatted', concat_ws(E'\n', d."street_address", nullif(concat_ws(' ', d."locality", d."region", d."postal_code"), ''), d."country"))) AS "claim") AS part
		WHERE d."tenant" = a."tenant" AND d."account_id" = a."id" AND d."kind" = 'residential');--> statement-breakpoint
UPDATE "id_passkeys" SET "transports" = to_jsonb("authenticator_transports");--> statement-breakpoint
-- Whatever was taken back since must not be given again.
DELETE FROM "id_oidc";--> statement-breakpoint
INSERT INTO "id_oidc" ("tenant", "type", "id", "payload", "expires_at")
SELECT g."tenant", 'Grant', g."id", jsonb_strip_nulls(jsonb_build_object(
	'kind', 'Grant', 'jti', g."id", 'accountId', g."account_id", 'clientId', g."client_id",
	'iat', extract(epoch FROM g."issued_at")::bigint, 'exp', extract(epoch FROM g."expires_at")::bigint,
	'openid', CASE WHEN answers."granted" IS NOT NULL THEN jsonb_build_object('scope', answers."granted") END,
	'rejected', CASE WHEN answers."refused" IS NOT NULL THEN jsonb_build_object('openid', jsonb_build_object('scope', answers."refused")) END
)), g."expires_at"
FROM "id_grants" g
CROSS JOIN LATERAL (
	SELECT string_agg(s."scope", ' ') FILTER (WHERE s."granted") AS "granted", string_agg(s."scope", ' ') FILTER (WHERE NOT s."granted") AS "refused"
	FROM "id_grant_scopes" s WHERE s."tenant" = g."tenant" AND s."grant_id" = g."id"
) AS answers;--> statement-breakpoint
UPDATE "id_tenants" t SET
	"names" = coalesce((SELECT jsonb_object_agg(n."locale", n."name") FROM "id_tenant_names" n WHERE n."tenant" = t."tenant"), '{}'),
	"logos" = coalesce((
		SELECT jsonb_strip_nulls(jsonb_build_object(
			'site', (jsonb_agg(shown."logo") FILTER (WHERE shown."service" IS NULL)) -> 0,
			'services', jsonb_object_agg(shown."service", shown."logo") FILTER (WHERE shown."service" IS NOT NULL)))
		FROM (SELECT l."service", jsonb_strip_nulls(jsonb_build_object(
			'light', jsonb_build_object('file', l."light_file", 'width', l."light_width", 'height', l."light_height"),
			'dark', CASE WHEN l."dark_file" IS NOT NULL THEN jsonb_build_object('file', l."dark_file", 'width', l."dark_width", 'height', l."dark_height") END)) AS "logo"
			FROM "id_logos" l WHERE l."tenant" = t."tenant") AS shown
	), '{}');--> statement-breakpoint
-- A service enrolled since has no secret, so cannot sign in to the release before until it is given one.
UPDATE "id_clients" c SET
	"names" = coalesce((SELECT jsonb_object_agg(n."locale", n."name") FROM "id_client_names" n WHERE n."tenant" = c."tenant" AND n."client_id" = c."id"), '{}'),
	"redirect_uris" = coalesce((SELECT jsonb_agg(u."uri" ORDER BY u."uri") FROM "id_client_uris" u WHERE u."tenant" = c."tenant" AND u."client_id" = c."id" AND u."use" = 'sign-in'), '[]'),
	"post_logout_redirect_uris" = coalesce((SELECT jsonb_agg(u."uri" ORDER BY u."uri") FROM "id_client_uris" u WHERE u."tenant" = c."tenant" AND u."client_id" = c."id" AND u."use" = 'sign-out'), '[]'),
	"claims" = coalesce((
		SELECT jsonb_object_agg(s."scope", coalesce((SELECT jsonb_agg(k."claim" ORDER BY k."claim") FROM "id_client_claims" k WHERE k."tenant" = s."tenant" AND k."scope" = s."scope"), '[]'))
		FROM "id_client_scopes" s WHERE s."tenant" = c."tenant" AND s."client_id" = c."id"
	), '{}');--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_gender";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_pronouns";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_device_type";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP CONSTRAINT "id_passkeys_transports";--> statement-breakpoint
ALTER TABLE "id_passkeys" DROP COLUMN "authenticator_transports";--> statement-breakpoint
ALTER TABLE "id_clients" DROP COLUMN "jwks_uri";--> statement-breakpoint
ALTER TABLE "id_clients" ALTER COLUMN "redirect_uris" DROP DEFAULT;--> statement-breakpoint
DROP TABLE "id_client_claims";--> statement-breakpoint
DROP TABLE "id_client_scopes";--> statement-breakpoint
DROP TABLE "id_client_uris";--> statement-breakpoint
DROP TABLE "id_client_names";--> statement-breakpoint
DROP TABLE "id_logos";--> statement-breakpoint
DROP TABLE "id_tenant_names";--> statement-breakpoint
DROP TABLE "id_addresses";--> statement-breakpoint
DROP TABLE "id_operations";--> statement-breakpoint
DROP TABLE "id_sealed_keys";--> statement-breakpoint
DROP TABLE "id_interactions";--> statement-breakpoint
DROP TABLE "id_replays";--> statement-breakpoint
DROP TABLE "id_pushed_requests";--> statement-breakpoint
DROP TABLE "id_refresh_tokens";--> statement-breakpoint
DROP TABLE "id_access_tokens";--> statement-breakpoint
DROP TABLE "id_authorization_codes";--> statement-breakpoint
DROP TABLE "id_session_clients";--> statement-breakpoint
DROP TABLE "id_sessions";--> statement-breakpoint
DROP TABLE "id_grant_scopes";--> statement-breakpoint
DROP TABLE "id_grants";
