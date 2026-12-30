CREATE TABLE "id_election_leavers" (
	"tenant" text NOT NULL,
	"uid" text NOT NULL,
	"account_id" text NOT NULL,
	"how" text NOT NULL,
	CONSTRAINT "id_election_leavers_tenant_uid_account_id_pk" PRIMARY KEY("tenant","uid","account_id"),
	CONSTRAINT "id_election_leavers_how" CHECK ("id_election_leavers"."how" in ('term_over', 'resigned', 'removed'))
);
--> statement-breakpoint
CREATE TABLE "id_election_results" (
	"tenant" text NOT NULL,
	"uid" text NOT NULL,
	"revision" integer NOT NULL,
	"position" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"meeting" text NOT NULL,
	"held_on" date NOT NULL,
	"url" text NOT NULL,
	"told_at" timestamp with time zone DEFAULT now() NOT NULL,
	"corrected_at" timestamp with time zone,
	CONSTRAINT "id_election_results_tenant_uid_pk" PRIMARY KEY("tenant","uid"),
	CONSTRAINT "id_election_results_revision" CHECK ("id_election_results"."revision" > 0)
);
--> statement-breakpoint
CREATE TABLE "id_position_holders" (
	"tenant" text NOT NULL,
	"held_id" text NOT NULL,
	"account_id" text NOT NULL,
	CONSTRAINT "id_position_holders_tenant_held_id_pk" PRIMARY KEY("tenant","held_id")
);
--> statement-breakpoint
CREATE TABLE "id_position_sites" (
	"tenant" text PRIMARY KEY NOT NULL,
	"founded_at" timestamp with time zone,
	"meetings_since" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "id_positions_held" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"position" text NOT NULL,
	"title" text NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"how" text NOT NULL,
	"result_uid" text,
	"given_by" text,
	"given_at" timestamp with time zone DEFAULT now() NOT NULL,
	"left_on" date,
	"left_how" text,
	"left_result_uid" text,
	"ended_by" text,
	"ended_at" timestamp with time zone,
	"taken_back_at" timestamp with time zone,
	"tell_on" date,
	CONSTRAINT "id_positions_held_tenant_id_pk" PRIMARY KEY("tenant","id"),
	CONSTRAINT "id_positions_held_how" CHECK ("id_positions_held"."how" in ('elected', 'filled', 'given', 'founding')),
	CONSTRAINT "id_positions_held_left_how" CHECK ("id_positions_held"."left_how" in ('term_over', 'resigned', 'removed')),
	CONSTRAINT "id_positions_held_result" CHECK (("id_positions_held"."how" in ('elected', 'filled')) = ("id_positions_held"."result_uid" is not null)),
	CONSTRAINT "id_positions_held_left" CHECK (num_nonnulls("id_positions_held"."left_on", "id_positions_held"."left_how", "id_positions_held"."ended_at") in (0, 3))
);
--> statement-breakpoint
CREATE TABLE "id_positions_waiting" (
	"tenant" text NOT NULL,
	"id" text NOT NULL,
	"email" text NOT NULL,
	"position" text NOT NULL,
	"title" text NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_positions_waiting_tenant_id_pk" PRIMARY KEY("tenant","id")
);
--> statement-breakpoint
ALTER TABLE "id_election_leavers" ADD CONSTRAINT "id_election_leavers_result_fk" FOREIGN KEY ("tenant","uid") REFERENCES "public"."id_election_results"("tenant","uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_election_leavers" ADD CONSTRAINT "id_election_leavers_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_position_holders" ADD CONSTRAINT "id_position_holders_held_fk" FOREIGN KEY ("tenant","held_id") REFERENCES "public"."id_positions_held"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_position_holders" ADD CONSTRAINT "id_position_holders_account_fk" FOREIGN KEY ("tenant","account_id") REFERENCES "public"."id_accounts"("tenant","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD CONSTRAINT "id_positions_held_result_fk" FOREIGN KEY ("tenant","result_uid") REFERENCES "public"."id_election_results"("tenant","uid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "id_positions_held" ADD CONSTRAINT "id_positions_held_left_fk" FOREIGN KEY ("tenant","left_result_uid") REFERENCES "public"."id_election_results"("tenant","uid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "id_election_results_position" ON "id_election_results" USING btree ("tenant","position","held_on");--> statement-breakpoint
CREATE INDEX "id_position_holders_account" ON "id_position_holders" USING btree ("tenant","account_id");--> statement-breakpoint
CREATE INDEX "id_positions_held_position" ON "id_positions_held" USING btree ("tenant","position");--> statement-breakpoint
CREATE INDEX "id_positions_held_tell" ON "id_positions_held" USING btree ("tenant","tell_on") WHERE "id_positions_held"."tell_on" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "id_positions_waiting_email" ON "id_positions_waiting" USING btree ("tenant",lower("email"),"position");