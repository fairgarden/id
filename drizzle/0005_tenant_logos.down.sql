-- Undoes 0005_tenant_logos.sql: every tenant shows the deployment's logos again.
-- The files stay where they are kept.
ALTER TABLE "id_tenants" DROP COLUMN "logos";
