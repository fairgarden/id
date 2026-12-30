-- Undoes 0021_position_keepers.sql: what each who holds a position was let do by
-- it. Who holds what stays as it is. After this, whoever set the organization
-- up may write positions down again where nobody is seen to have one that lets
-- them, and whoever could under other documents has no part in it any more.
ALTER TABLE "id_positions_held" DROP CONSTRAINT "id_positions_held_keeps";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP COLUMN "keeps";--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "in_effect_at" timestamp with time zone;
