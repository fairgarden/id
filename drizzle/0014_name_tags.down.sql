-- Undoes 0014_name_tags.sql: which name tags were made, by whom and what they
-- say is forgotten, with how far each tray is moved and how a tray of the
-- organization's own is laid out. The tags themselves are as they were
-- printed, and what is locked for one stays locked.
DROP TABLE "id_name_tags";--> statement-breakpoint
DROP TABLE "id_name_tag_batches";--> statement-breakpoint
DROP TABLE "id_name_tag_tray_cards";--> statement-breakpoint
DROP TABLE "id_name_tag_trays";
