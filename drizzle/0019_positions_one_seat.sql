ALTER TABLE "id_election_results" ADD COLUMN "one_seat" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "settled_on" date;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "settled_how" text;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "settled_by" text;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "settled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD CONSTRAINT "id_positions_held_settled_how" CHECK ("id_positions_held"."settled_how" in ('term_over', 'resigned', 'removed'));--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD CONSTRAINT "id_positions_held_settled" CHECK (num_nonnulls("id_positions_held"."settled_on", "id_positions_held"."settled_how", "id_positions_held"."settled_at") in (0, 3));