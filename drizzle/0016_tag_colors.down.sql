-- Undoes 0016_tag_colors.sql: what color each name tag has, and which position
-- or committee it has that for, is forgotten. The tags themselves are as they
-- were printed, and one that is printed again from here is white.
ALTER TABLE "id_name_tags" DROP CONSTRAINT "id_name_tags_role";--> statement-breakpoint
ALTER TABLE "id_name_tags" DROP CONSTRAINT "id_name_tags_color";--> statement-breakpoint
ALTER TABLE "id_name_tags" DROP COLUMN "role";--> statement-breakpoint
ALTER TABLE "id_name_tags" DROP COLUMN "color";
