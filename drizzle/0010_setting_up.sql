CREATE TABLE "id_organizations" (
	"tenant" text PRIMARY KEY NOT NULL,
	"opened_by" text NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"set_up_at" timestamp with time zone
);
