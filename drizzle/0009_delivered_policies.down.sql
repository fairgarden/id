-- Undoes 0009_delivered_policies.sql. The policies that procedure delivered are
-- forgotten, and the service runs the one it was deployed with; each is
-- delivered again to a release that has a place for it.
DROP TABLE "id_delivered_policies";
