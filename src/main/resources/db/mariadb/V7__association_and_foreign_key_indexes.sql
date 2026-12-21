-- B-17 / BACKEND_SCHEMA S-06, MariaDB side of SQLite V44. InnoDB already
-- indexes every foreign-key column, so only the association scope columns
-- without a foreign key and the composite list indexes are added. Tables and
-- columns that exist only in the SQLite series (B-19) are left out.
create index if not exists idx_accounts_association on accounts (association_id);
create index if not exists idx_annual_balance_lines_category on annual_balance_lines (category_id);
create index if not exists idx_assemblies_association on assemblies (association_id);
create index if not exists idx_attendance_sessions_activity on attendance_sessions (activity_id, `date`);
create index if not exists idx_budget_lines_category on budget_lines (category_id);
create index if not exists idx_events_association on events (association_id, start_datetime);
create index if not exists idx_inventory_items_association on inventory_items (association_id);
create index if not exists idx_journal_entries_association on journal_entries (association_id);
create index if not exists idx_payment_methods_association on payment_methods (association_id);
create index if not exists idx_transactions_association on transactions (association_id, `date`);
create index if not exists idx_transactions_category on transactions (category_id);
create index if not exists idx_user_associations_association on user_associations (association_id, status);
create index if not exists idx_users_email on users (email);
