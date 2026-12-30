ALTER TABLE "id_positions_held" DROP COLUMN "in_effect_at";--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "keeps" text;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD CONSTRAINT "id_positions_held_keeps" CHECK ("id_positions_held"."keeps" in ('all', 'some', 'before'));