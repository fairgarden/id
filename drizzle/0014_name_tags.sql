CREATE TABLE "id_name_tag_batches" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"made_by" text NOT NULL,
	"made_at" timestamp with time zone DEFAULT now() NOT NULL,
	"medium" text NOT NULL,
	"tray" text,
	"size" text NOT NULL,
	"with_since" boolean NOT NULL,
	CONSTRAINT "id_name_tag_batches_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_name_tag_batches_medium" CHECK ("id_name_tag_batches"."medium" in ('tray', 'pictures', 'fold', 'sheets')),
	CONSTRAINT "id_name_tag_batches_size" CHECK ("id_name_tag_batches"."size" in ('card', 'neck')),
	CONSTRAINT "id_name_tag_batches_tray" CHECK (("id_name_tag_batches"."tray" is not null) = ("id_name_tag_batches"."medium" = 'tray')),
	CONSTRAINT "id_name_tag_batches_card" CHECK ("id_name_tag_batches"."size" = 'card' or "id_name_tag_batches"."medium" in ('fold', 'sheets'))
);
--> statement-breakpoint
CREATE TABLE "id_name_tag_tray_cards" (
	"tenant" text NOT NULL,
	"tray" text NOT NULL,
	"place" integer NOT NULL,
	"from_left" integer NOT NULL,
	"from_top" integer NOT NULL,
	CONSTRAINT "id_name_tag_tray_cards_tenant_tray_place_pk" PRIMARY KEY("tenant","tray","place")
);
--> statement-breakpoint
CREATE TABLE "id_name_tag_trays" (
	"tenant" text NOT NULL,
	"tray" text NOT NULL,
	"move_right" integer DEFAULT 0 NOT NULL,
	"move_down" integer DEFAULT 0 NOT NULL,
	"paper_width" integer,
	"paper_height" integer,
	"upright" boolean,
	"in_inches" boolean,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_name_tag_trays_tenant_tray_pk" PRIMARY KEY("tenant","tray"),
	CONSTRAINT "id_name_tag_trays_own" CHECK (num_nonnulls("id_name_tag_trays"."paper_width", "id_name_tag_trays"."paper_height", "id_name_tag_trays"."upright", "id_name_tag_trays"."in_inches") = case when "id_name_tag_trays"."tray" = 'own' then 4 else 0 end)
);
--> statement-breakpoint
CREATE TABLE "id_name_tags" (
	"tenant" text NOT NULL,
	"batch_id" text NOT NULL,
	"account_id" text NOT NULL,
	"place" integer NOT NULL,
	"name" text NOT NULL,
	"username" text NOT NULL,
	"address" text NOT NULL,
	"member_since" timestamp with time zone,
	"chip_written_at" timestamp with time zone,
	CONSTRAINT "id_name_tags_tenant_batch_id_account_id_pk" PRIMARY KEY("tenant","batch_id","account_id")
);
--> statement-breakpoint
ALTER TABLE "id_name_tag_tray_cards" ADD CONSTRAINT "id_name_tag_tray_cards_tray_fk" FOREIGN KEY ("tenant","tray") REFERENCES "public"."id_name_tag_trays"("tenant","tray") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_name_tags" ADD CONSTRAINT "id_name_tags_batch_fk" FOREIGN KEY ("tenant","batch_id") REFERENCES "public"."id_name_tag_batches"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_name_tags" ADD CONSTRAINT "id_name_tags_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_name_tag_batches_made" ON "id_name_tag_batches" USING btree ("tenant","made_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "id_name_tags_account" ON "id_name_tags" USING btree ("tenant","account_id");