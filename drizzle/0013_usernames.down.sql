-- Undoes 0013_usernames.sql: nobody has a username, and which anybody had is
-- forgotten, with what was asked and done about one, and with who started to
-- join. Nothing else of anybody's changes: a name that was locked for a name
-- tag stays locked, and no more says why. What is forgotten can't be found
-- again: once this is applied anew, a username is whose name is first, so one
-- that was somebody's can come to be somebody else's, and nobody has one until
-- the service that keeps the membership says anew that they joined. Go back
-- this far only before usernames are in use.
DELETE FROM "id_detail_requests" WHERE "detail" = 'username';--> statement-breakpoint
DELETE FROM "id_detail_events" WHERE "detail" = 'username';--> statement-breakpoint
ALTER TABLE "id_detail_requests" DROP CONSTRAINT "id_detail_requests_of";--> statement-breakpoint
ALTER TABLE "id_detail_requests" DROP CONSTRAINT "id_detail_requests_outcome";--> statement-breakpoint
ALTER TABLE "id_detail_events" DROP CONSTRAINT "id_detail_events_detail";--> statement-breakpoint
ALTER TABLE "id_detail_events" DROP CONSTRAINT "id_detail_events_act";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_username_taken";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_username_agreed";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP CONSTRAINT "id_accounts_username";--> statement-breakpoint
ALTER TABLE "id_detail_locks" DROP COLUMN "on_name_tag";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "username_tries_since";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "username_tries";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "username_taken";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "username_agreed_at";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "username";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "joining_since";--> statement-breakpoint
DROP TABLE "id_usernames";--> statement-breakpoint
DROP TABLE "id_username_digests";--> statement-breakpoint
DROP TABLE "id_username_keys";--> statement-breakpoint
ALTER TABLE "id_detail_requests" ADD CONSTRAINT "id_detail_requests_of" CHECK ("id_detail_requests"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address'));--> statement-breakpoint
ALTER TABLE "id_detail_requests" ADD CONSTRAINT "id_detail_requests_outcome" CHECK ("id_detail_requests"."outcome" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused'));--> statement-breakpoint
ALTER TABLE "id_detail_events" ADD CONSTRAINT "id_detail_events_detail" CHECK ("id_detail_events"."detail" in ('legal_name', 'preferred_name', 'mailing_address', 'residential_address'));--> statement-breakpoint
ALTER TABLE "id_detail_events" ADD CONSTRAINT "id_detail_events_act" CHECK ("id_detail_events"."act" in ('verified', 'corrected', 'accepted', 'turned_down', 'refused', 'locked', 'unlocked'));
