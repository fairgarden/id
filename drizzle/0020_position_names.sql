CREATE TABLE "id_position_names" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"title" text NOT NULL,
	"is_said" boolean NOT NULL,
	"goes_by" text,
	CONSTRAINT "id_position_names_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_position_names_goes_by" CHECK ("id_position_names"."goes_by" is null or (not "id_position_names"."is_said" and "id_position_names"."goes_by" <> "id_position_names"."id"))
);
--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD COLUMN "in_effect_at" timestamp with time zone;