-- Audit log is append-only (ADR-006, PRD P10; BACKEND_SCHEMA S-02, backlog B-09).
-- association_id becomes a plain historical value (no foreign key, the log
-- outlives the association) and association_label keeps its name.
-- user_id keeps ON DELETE SET NULL: InnoDB foreign-key actions do not fire
-- triggers, so the triggers below can refuse every UPDATE and DELETE.
alter table audit_log drop foreign key fk_audit_log_association_id;
alter table audit_log add column association_label varchar(255) null after association_id;
update audit_log l join associations a on a.id = l.association_id set l.association_label = a.name;
create trigger audit_log_no_delete before delete on audit_log for each row
    signal sqlstate '45000' set message_text = 'audit_log is append-only';
create trigger audit_log_no_update before update on audit_log for each row
    signal sqlstate '45000' set message_text = 'audit_log is append-only';
