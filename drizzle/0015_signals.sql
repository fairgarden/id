CREATE TABLE "id_signals" (
	"tenant" text NOT NULL,
	"account_id" text NOT NULL,
	"client_id" text NOT NULL,
	"kind" text NOT NULL,
	"sid" text DEFAULT '' NOT NULL,
	"claims" text[] DEFAULT '{}'::text[] NOT NULL,
	"scopes" text[] DEFAULT '{}'::text[] NOT NULL,
	"jti" text NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	"happened_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "id_signals_tenant_account_id_client_id_kind_sid_pk" PRIMARY KEY("tenant","account_id","client_id","kind","sid"),
	CONSTRAINT "id_signals_kind" CHECK ("id_signals"."kind" in ('sessions-ended', 'sign-in-ended', 'claims-changed')),
	CONSTRAINT "id_signals_sid" CHECK (("id_signals"."sid" <> '') = ("id_signals"."kind" = 'sign-in-ended')),
	CONSTRAINT "id_signals_claims" CHECK ((cardinality("id_signals"."claims") + cardinality("id_signals"."scopes") > 0) = ("id_signals"."kind" = 'claims-changed'))
);
--> statement-breakpoint
ALTER TABLE "id_session_clients" DROP CONSTRAINT "id_session_clients_session_fk";
--> statement-breakpoint
ALTER TABLE "id_accounts" ADD COLUMN "signed_out_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "id_signals_next" ON "id_signals" USING btree ("tenant","next_at");--> statement-breakpoint
CREATE INDEX "id_signals_expires" ON "id_signals" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "id_session_clients" ADD CONSTRAINT "id_session_clients_session_fk" FOREIGN KEY ("tenant","session_id") REFERENCES "public"."id_sessions"("tenant","id") ON DELETE cascade ON UPDATE cascade;