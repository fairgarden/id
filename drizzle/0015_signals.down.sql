-- Undoes 0015_signals.sql: what services had yet to be told is forgotten, so
-- each hears of it as somebody next signs in there, and whose sessions were to
-- end there go on for as long as they last. Nobody is signed in here again who
-- signed out.
ALTER TABLE "id_session_clients" DROP CONSTRAINT "id_session_clients_session_fk";--> statement-breakpoint
ALTER TABLE "id_session_clients" ADD CONSTRAINT "id_session_clients_session_fk" FOREIGN KEY ("tenant","session_id") REFERENCES "public"."id_sessions"("tenant","id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "id_accounts" DROP COLUMN "signed_out_at";--> statement-breakpoint
DROP TABLE "id_signals";
