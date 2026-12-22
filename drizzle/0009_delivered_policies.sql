CREATE TABLE "id_delivered_policies" (
	"tenant" text NOT NULL,
	"base" text NOT NULL,
	"version" integer NOT NULL,
	"adopted_at" timestamp with time zone NOT NULL,
	"revision" text NOT NULL,
	"minified" "bytea",
	"whole" "bytea",
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_delivered_policies_pk" PRIMARY KEY("tenant","base")
);
