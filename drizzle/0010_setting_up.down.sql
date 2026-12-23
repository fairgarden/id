-- Undoes 0010_setting_up.sql: who opened each site is forgotten. One that was
-- still being set up counts as set up, since it has an account.
DROP TABLE "id_organizations";
