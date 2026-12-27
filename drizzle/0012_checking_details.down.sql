-- Undoes 0012_checking_details.sql: what people asked to have checked is
-- forgotten, with what waited to be accepted, what is locked, and what was done
-- to whose details. Nobody's details change. What was checked in a way that
-- nothing before this has a place for counts as never checked: that people know
-- somebody by their preferred name, and that something official came to them at
-- an address.
DROP TABLE "id_detail_events";--> statement-breakpoint
DROP TABLE "id_detail_locks";--> statement-breakpoint
DROP TABLE "id_detail_requests";--> statement-breakpoint
DELETE FROM "id_verifications" WHERE "detail" = 'preferred_name' OR "method" IN ('in_use', 'in_person', 'official_mail');--> statement-breakpoint
ALTER TABLE "id_verifications" DROP CONSTRAINT "id_verifications_method_said";--> statement-breakpoint
ALTER TABLE "id_verifications" DROP CONSTRAINT "id_verifications_detail";--> statement-breakpoint
ALTER TABLE "id_verifications" DROP CONSTRAINT "id_verifications_method";--> statement-breakpoint
ALTER TABLE "id_verifications" DROP COLUMN "method_said";--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_detail" CHECK ("id_verifications"."detail" in ('legal_name', 'mailing_address', 'residential_address'));--> statement-breakpoint
ALTER TABLE "id_verifications" ADD CONSTRAINT "id_verifications_method" CHECK ("id_verifications"."method" in ('letter', 'identity_document', 'voided_check', 'payment', 'other'));
