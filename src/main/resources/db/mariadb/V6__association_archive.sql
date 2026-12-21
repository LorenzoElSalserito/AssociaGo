-- Associations are archived, not deleted (BACKEND_SCHEMA S-03, backlog B-11).
alter table associations add column archived_at datetime(6) null;
