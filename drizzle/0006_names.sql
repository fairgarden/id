ALTER TABLE "id_clients" ADD COLUMN "names" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "id_tenants" ADD COLUMN "names" jsonb DEFAULT '{}'::jsonb NOT NULL;