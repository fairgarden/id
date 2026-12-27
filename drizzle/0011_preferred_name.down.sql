-- Undoes 0011_preferred_name.sql: everybody has one name again, "name", which
-- is the one they were shown by all along. The legal name of somebody who
-- preferred another is forgotten, and so is what was checked of anybody, and
-- when an account passed to whoever proved its address.
DROP TABLE "id_verifications";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "legal_name";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "preferred_name";--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "passed_on_at";
