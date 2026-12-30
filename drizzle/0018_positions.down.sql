-- Undoes 0018_positions.sql: who holds which position, who held it before, and
-- what meetings decided of that, is forgotten. Whoever had what a position lets
-- somebody do has it no more, unless the service that keeps the membership says
-- so itself, as it did before.
DROP TABLE "id_positions_waiting";--> statement-breakpoint
DROP TABLE "id_position_holders";--> statement-breakpoint
DROP TABLE "id_positions_held";--> statement-breakpoint
DROP TABLE "id_election_leavers";--> statement-breakpoint
DROP TABLE "id_election_results";--> statement-breakpoint
DROP TABLE "id_position_sites";
