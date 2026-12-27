ALTER TABLE "id_name_tags" ADD COLUMN "color" text DEFAULT 'white' NOT NULL;--> statement-breakpoint
ALTER TABLE "id_name_tags" ADD COLUMN "role" text;--> statement-breakpoint
ALTER TABLE "id_name_tags" ADD CONSTRAINT "id_name_tags_color" CHECK ("id_name_tags"."color" in ('white', 'blue', 'green', 'yellow', 'orange', 'red', 'purple'));--> statement-breakpoint
ALTER TABLE "id_name_tags" ADD CONSTRAINT "id_name_tags_role" CHECK ("id_name_tags"."role" is null or "id_name_tags"."color" <> 'white');