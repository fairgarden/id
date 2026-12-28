-- Undoes 0017_contact_uses.sql: which services had something sent to whom, and
-- when last, is forgotten. Nothing that was sent is undone.
DROP TABLE "id_contact_uses";
