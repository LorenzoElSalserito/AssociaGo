-- Associations are archived, not deleted (BACKEND_SCHEMA S-03, backlog B-11).
-- Deleting an association used to fail on some foreign keys or cascade-delete
-- accounting records that must be kept for ten years (art. 2220 c.c.).
-- archived_at marks an archived association; NULL means in use. Its data stay.
ALTER TABLE associations ADD COLUMN archived_at DATETIME;
