-- Undoes 0006_names.sql: every site and service goes by its one name again, in
-- every language.
ALTER TABLE "id_tenants" DROP COLUMN "names";--> statement-breakpoint
ALTER TABLE "id_clients" DROP COLUMN "names";
