-- Undoes 0019_positions_one_seat.sql: whether a position had one seat as a
-- result was told, and when somebody's time with it was to be over by hand
-- where a result had that sooner. Who holds what stays as it is. A result that
-- is taken back after this brings back no day that somebody had written down.
ALTER TABLE "id_positions_held" DROP CONSTRAINT "id_positions_held_settled";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP CONSTRAINT "id_positions_held_settled_how";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP COLUMN "settled_at";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP COLUMN "settled_by";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP COLUMN "settled_how";--> statement-breakpoint
ALTER TABLE "id_positions_held" DROP COLUMN "settled_on";--> statement-breakpoint
ALTER TABLE "id_election_results" DROP COLUMN "one_seat";
