-- Undoes 0020_position_names.sql: which positions the organization's documents
-- ever had, and that somebody was seen to hold one in good standing. Who holds
-- what stays as it is, by the names it has. After this, whoever set the
-- organization up may write positions down again where everybody who may since
-- is on hold.
ALTER TABLE "id_positions_held" DROP COLUMN "in_effect_at";--> statement-breakpoint
DROP TABLE "id_position_names";
