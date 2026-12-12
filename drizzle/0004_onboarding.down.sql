-- Undoes 0004_onboarding.sql, and with it everyone's language, gender and
-- pronouns, and every verification link already sent.
DROP TABLE "id_email_verifications";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "pronouns";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "locale";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "gender";
