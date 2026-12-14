-- Undoes 0008_passkey_domains.sql: which domain each passkey works on is
-- forgotten, so every one an account has is asked for wherever it signs in.
ALTER TABLE "id_passkeys" DROP COLUMN "rp_id";
