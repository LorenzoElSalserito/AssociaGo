-- B-16 / BACKEND_SCHEMA S-08 (DAT-007) and B-22 / S-16 on MariaDB: counterpart of
-- SQLite V47, same rules, nothing lost:
--   * a link to a row that no longer exists is cleared (NULL) and its old value kept
--     in data_review_items (DANGLING_REFERENCE);
--   * a row whose required parent no longer exists is kept whole, as JSON, in
--     parked_rows (PARKED_ROW) and removed from its table, parents first; foreign
--     key checks are off meanwhile, so nothing cascades;
--   * the keys are added with checks back on, so MariaDB verifies every row.
-- Columns absent from the MariaDB series or already keyed are skipped: transactions.verified_by.
-- Generated from a MariaDB database at V9; tested on MariaDB (desktop/test/mariadb-migration.test.mjs).

CREATE TABLE parked_rows (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    association_id BIGINT NULL,
    table_name VARCHAR(64) NOT NULL,
    row_id BIGINT NULL,
    reason VARCHAR(1000) NOT NULL,
    data LONGTEXT NOT NULL,
    source VARCHAR(32) NULL,
    parked_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
    KEY idx_parked_rows_association (association_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1. Unique association slug. Later duplicates get their id appended.
UPDATE associations a JOIN (SELECT slug, min(id) AS keep_id FROM associations GROUP BY slug) k ON k.slug = a.slug
SET a.slug = concat(a.slug, '-', a.id) WHERE a.id <> k.keep_id;
ALTER TABLE associations ADD CONSTRAINT uq_associations_slug UNIQUE (slug);

-- 2. One card number per association. An empty number is no number.
UPDATE user_associations SET membership_card_number = NULL WHERE trim(membership_card_number) = '';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT ua.association_id, 'DUPLICATE_CARD_NUMBER', 'UserAssociation', ua.id, ua.user_id, ua.membership_card_number, 'V10'
FROM user_associations ua
JOIN (SELECT association_id, upper(trim(membership_card_number)) AS card, min(id) AS keep_id
      FROM user_associations WHERE membership_card_number IS NOT NULL
      GROUP BY association_id, upper(trim(membership_card_number))) k
  ON k.association_id = ua.association_id AND k.card = upper(trim(ua.membership_card_number))
WHERE ua.id <> k.keep_id;
UPDATE user_associations ua JOIN data_review_items r ON r.entity_id = ua.id AND r.kind = 'DUPLICATE_CARD_NUMBER' AND r.source = 'V10'
SET ua.membership_card_number = NULL;
ALTER TABLE user_associations ADD CONSTRAINT uq_user_associations_card UNIQUE (association_id, membership_card_number);

-- 2b. Columns that may be cleared accept NULL, as on SQLite (links cleared when their target goes,
--     rows waiting to be assigned to an association).
ALTER TABLE `assemblies` MODIFY `association_id` BIGINT NULL;
ALTER TABLE `inventory_items` MODIFY `association_id` BIGINT NULL;
ALTER TABLE `inventory_loans` MODIFY `user_association_id` BIGINT NULL;

-- 3. Broken links, parents first, with foreign key checks off (nothing cascades).
SET FOREIGN_KEY_CHECKS = 0;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'accounts', c.id, concat('association_id -> associations ', c.`association_id`), JSON_OBJECT('id', c.`id`, 'association_id', c.`association_id`, 'balance', c.`balance`, 'code', c.`code`, 'created_at', c.`created_at`, 'is_active', c.`is_active`, 'name', c.`name`, 'parent_account_id', c.`parent_account_id`, 'type', c.`type`, 'updated_at', c.`updated_at`), 'V10'
FROM `accounts` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'accounts' AND pr.source = 'V10' AND pr.reason LIKE 'association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `accounts` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'accounts', c.id, c.`parent_account_id`, 'parent_account_id -> accounts', 'V10', 'OPEN', NULL
FROM `accounts` c LEFT JOIN `accounts` p ON p.id = c.`parent_account_id` WHERE c.`parent_account_id` IS NOT NULL AND p.id IS NULL;
UPDATE `accounts` c LEFT JOIN `accounts` p ON p.id = c.`parent_account_id` SET c.`parent_account_id` = NULL WHERE c.`parent_account_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_instructors', c.id, concat('activity_id -> activities ', c.`activity_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'certifications', c.`certifications`, 'compensation', c.`compensation`, 'compensation_type', c.`compensation_type`, 'created_at', c.`created_at`, 'email', c.`email`, 'first_name', c.`first_name`, 'is_active', c.`is_active`, 'last_name', c.`last_name`, 'notes', c.`notes`, 'phone', c.`phone`, 'specialization', c.`specialization`, 'updated_at', c.`updated_at`, 'user_association_id', c.`user_association_id`), 'V10'
FROM `activity_instructors` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'activity_instructors' AND pr.source = 'V10' AND pr.reason LIKE 'activity_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `activity_instructors` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_instructors', c.id, c.`user_association_id`, 'user_association_id -> user_associations', 'V10', 'OPEN', NULL
FROM `activity_instructors` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `activity_instructors` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` SET c.`user_association_id` = NULL WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'invoices', c.id, concat('association_id -> associations ', c.`association_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'amount', c.`amount`, 'association_id', c.`association_id`, 'cancellation_reason', c.`cancellation_reason`, 'created_at', c.`created_at`, 'description', c.`description`, 'due_date', c.`due_date`, 'event_id', c.`event_id`, 'file_path', c.`file_path`, 'is_cancelled', c.`is_cancelled`, 'is_paid', c.`is_paid`, 'issue_date', c.`issue_date`, 'notes', c.`notes`, 'number', c.`number`, 'payment_date', c.`payment_date`, 'type', c.`type`, 'updated_at', c.`updated_at`, 'user_association_id', c.`user_association_id`), 'V10'
FROM `invoices` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'invoices' AND pr.source = 'V10' AND pr.reason LIKE 'association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `invoices` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.`user_association_id`, 'user_association_id -> user_associations', 'V10', 'OPEN', NULL
FROM `invoices` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `invoices` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` SET c.`user_association_id` = NULL WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.`event_id`, 'event_id -> events', 'V10', 'OPEN', NULL
FROM `invoices` c LEFT JOIN `events` p ON p.id = c.`event_id` WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
UPDATE `invoices` c LEFT JOIN `events` p ON p.id = c.`event_id` SET c.`event_id` = NULL WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.`activity_id`, 'activity_id -> activities', 'V10', 'OPEN', NULL
FROM `invoices` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
UPDATE `invoices` c LEFT JOIN `activities` p ON p.id = c.`activity_id` SET c.`activity_id` = NULL WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_participants', c.id, concat('user_id -> users ', c.`user_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'amount_paid', c.`amount_paid`, 'cancellation_date', c.`cancellation_date`, 'cancellation_reason', c.`cancellation_reason`, 'coupon_code', c.`coupon_code`, 'created_at', c.`created_at`, 'discount_amount', c.`discount_amount`, 'discount_type', c.`discount_type`, 'expiration_date', c.`expiration_date`, 'invoice_id', c.`invoice_id`, 'is_active', c.`is_active`, 'is_paid', c.`is_paid`, 'notes', c.`notes`, 'original_amount', c.`original_amount`, 'payment_date', c.`payment_date`, 'payment_method', c.`payment_method`, 'registration_date', c.`registration_date`, 'updated_at', c.`updated_at`, 'user_id', c.`user_id`, 'coupon_id', c.`coupon_id`, 'amount_due', c.`amount_due`), 'V10'
FROM `activity_participants` c LEFT JOIN `users` p ON p.id = c.`user_id` WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'activity_participants' AND pr.source = 'V10' AND pr.reason LIKE 'user_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `activity_participants` c LEFT JOIN `users` p ON p.id = c.`user_id` WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_participants', c.id, concat('activity_id -> activities ', c.`activity_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'amount_paid', c.`amount_paid`, 'cancellation_date', c.`cancellation_date`, 'cancellation_reason', c.`cancellation_reason`, 'coupon_code', c.`coupon_code`, 'created_at', c.`created_at`, 'discount_amount', c.`discount_amount`, 'discount_type', c.`discount_type`, 'expiration_date', c.`expiration_date`, 'invoice_id', c.`invoice_id`, 'is_active', c.`is_active`, 'is_paid', c.`is_paid`, 'notes', c.`notes`, 'original_amount', c.`original_amount`, 'payment_date', c.`payment_date`, 'payment_method', c.`payment_method`, 'registration_date', c.`registration_date`, 'updated_at', c.`updated_at`, 'user_id', c.`user_id`, 'coupon_id', c.`coupon_id`, 'amount_due', c.`amount_due`), 'V10'
FROM `activity_participants` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'activity_participants' AND pr.source = 'V10' AND pr.reason LIKE 'activity_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `activity_participants` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_participants', c.id, c.`coupon_id`, 'coupon_id -> coupons', 'V10', 'OPEN', NULL
FROM `activity_participants` c LEFT JOIN `coupons` p ON p.id = c.`coupon_id` WHERE c.`coupon_id` IS NOT NULL AND p.id IS NULL;
UPDATE `activity_participants` c LEFT JOIN `coupons` p ON p.id = c.`coupon_id` SET c.`coupon_id` = NULL WHERE c.`coupon_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_participants', c.id, c.`invoice_id`, 'invoice_id -> invoices', 'V10', 'OPEN', NULL
FROM `activity_participants` c LEFT JOIN `invoices` p ON p.id = c.`invoice_id` WHERE c.`invoice_id` IS NOT NULL AND p.id IS NULL;
UPDATE `activity_participants` c LEFT JOIN `invoices` p ON p.id = c.`invoice_id` SET c.`invoice_id` = NULL WHERE c.`invoice_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_schedules', c.id, concat('activity_id -> activities ', c.`activity_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'created_at', c.`created_at`, 'day_of_week', c.`day_of_week`, 'end_time', c.`end_time`, 'instructor_id', c.`instructor_id`, 'is_active', c.`is_active`, 'location', c.`location`, 'notes', c.`notes`, 'start_time', c.`start_time`, 'updated_at', c.`updated_at`), 'V10'
FROM `activity_schedules` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'activity_schedules' AND pr.source = 'V10' AND pr.reason LIKE 'activity_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `activity_schedules` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'ROW_WITHOUT_ASSOCIATION', 'assemblies', c.id, c.`association_id`, 'association_id -> associations', 'V10', 'OPEN', NULL
FROM `assemblies` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `assemblies` c LEFT JOIN `associations` p ON p.id = c.`association_id` SET c.`association_id` = NULL WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_documents', c.id, concat('assembly_id -> assemblies ', c.`assembly_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'created_at', c.`created_at`, 'description', c.`description`, 'file_path', c.`file_path`, 'file_size', c.`file_size`, 'is_mandatory', c.`is_mandatory`, 'mime_type', c.`mime_type`, 'name', c.`name`, 'type', c.`type`), 'V10'
FROM `assembly_documents` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_documents' AND pr.source = 'V10' AND pr.reason LIKE 'assembly_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_documents` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_motions', c.id, concat('assembly_id -> assemblies ', c.`assembly_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'created_at', c.`created_at`, 'decision_summary', c.`decision_summary`, 'decision_taken', c.`decision_taken`, 'description', c.`description`, 'is_approved', c.`is_approved`, 'is_planned', c.`is_planned`, 'notes', c.`notes`, 'order_number', c.`order_number`, 'title', c.`title`, 'updated_at', c.`updated_at`, 'valid_votes', c.`valid_votes`, 'votes_abstain', c.`votes_abstain`, 'votes_against', c.`votes_against`, 'votes_in_favor', c.`votes_in_favor`, 'voting_type', c.`voting_type`), 'V10'
FROM `assembly_motions` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_motions' AND pr.source = 'V10' AND pr.reason LIKE 'assembly_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_motions` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_participants', c.id, concat('assembly_id -> assemblies ', c.`assembly_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'check_in_time', c.`check_in_time`, 'check_out_time', c.`check_out_time`, 'notes', c.`notes`, 'participation_type', c.`participation_type`, 'proxy_receiver_id', c.`proxy_receiver_id`, 'role', c.`role`, 'user_association_id', c.`user_association_id`), 'V10'
FROM `assembly_participants` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_participants' AND pr.source = 'V10' AND pr.reason LIKE 'assembly_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_participants` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_participants', c.id, concat('user_association_id -> user_associations ', c.`user_association_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'check_in_time', c.`check_in_time`, 'check_out_time', c.`check_out_time`, 'notes', c.`notes`, 'participation_type', c.`participation_type`, 'proxy_receiver_id', c.`proxy_receiver_id`, 'role', c.`role`, 'user_association_id', c.`user_association_id`), 'V10'
FROM `assembly_participants` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_participants' AND pr.source = 'V10' AND pr.reason LIKE 'user_association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_participants` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'DANGLING_REFERENCE', 'assembly_participants', c.id, c.`proxy_receiver_id`, 'proxy_receiver_id -> user_associations', 'V10', 'OPEN', NULL
FROM `assembly_participants` c LEFT JOIN `user_associations` p ON p.id = c.`proxy_receiver_id` WHERE c.`proxy_receiver_id` IS NOT NULL AND p.id IS NULL;
UPDATE `assembly_participants` c LEFT JOIN `user_associations` p ON p.id = c.`proxy_receiver_id` SET c.`proxy_receiver_id` = NULL WHERE c.`proxy_receiver_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_votes', c.id, concat('assembly_id -> assemblies ', c.`assembly_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'created_at', c.`created_at`, 'motion_id', c.`motion_id`, 'notes', c.`notes`, 'user_association_id', c.`user_association_id`, 'vote', c.`vote`), 'V10'
FROM `assembly_votes` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_votes' AND pr.source = 'V10' AND pr.reason LIKE 'assembly_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_votes` c LEFT JOIN `assemblies` p ON p.id = c.`assembly_id` WHERE c.`assembly_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_votes', c.id, concat('motion_id -> assembly_motions ', c.`motion_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'created_at', c.`created_at`, 'motion_id', c.`motion_id`, 'notes', c.`notes`, 'user_association_id', c.`user_association_id`, 'vote', c.`vote`), 'V10'
FROM `assembly_votes` c LEFT JOIN `assembly_motions` p ON p.id = c.`motion_id` WHERE c.`motion_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_votes' AND pr.source = 'V10' AND pr.reason LIKE 'motion_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_votes` c LEFT JOIN `assembly_motions` p ON p.id = c.`motion_id` WHERE c.`motion_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_votes', c.id, concat('user_association_id -> user_associations ', c.`user_association_id`), JSON_OBJECT('id', c.`id`, 'assembly_id', c.`assembly_id`, 'created_at', c.`created_at`, 'motion_id', c.`motion_id`, 'notes', c.`notes`, 'user_association_id', c.`user_association_id`, 'vote', c.`vote`), 'V10'
FROM `assembly_votes` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'assembly_votes' AND pr.source = 'V10' AND pr.reason LIKE 'user_association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `assembly_votes` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'ROW_WITHOUT_ASSOCIATION', 'inventory_items', c.id, c.`association_id`, 'association_id -> associations', 'V10', 'OPEN', NULL
FROM `inventory_items` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `inventory_items` c LEFT JOIN `associations` p ON p.id = c.`association_id` SET c.`association_id` = NULL WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'inventory_items', c.id, c.`assigned_to`, 'assigned_to -> users', 'V10', 'OPEN', NULL
FROM `inventory_items` c LEFT JOIN `users` p ON p.id = c.`assigned_to` WHERE c.`assigned_to` IS NOT NULL AND p.id IS NULL;
UPDATE `inventory_items` c LEFT JOIN `users` p ON p.id = c.`assigned_to` SET c.`assigned_to` = NULL WHERE c.`assigned_to` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`verified_by`, 'verified_by -> users', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `users` p ON p.id = c.`verified_by` WHERE c.`verified_by` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `users` p ON p.id = c.`verified_by` SET c.`verified_by` = NULL WHERE c.`verified_by` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`activity_id`, 'activity_id -> activities', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `activities` p ON p.id = c.`activity_id` WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `activities` p ON p.id = c.`activity_id` SET c.`activity_id` = NULL WHERE c.`activity_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`event_id`, 'event_id -> events', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `events` p ON p.id = c.`event_id` WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `events` p ON p.id = c.`event_id` SET c.`event_id` = NULL WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`user_id`, 'user_id -> users', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `users` p ON p.id = c.`user_id` WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `users` p ON p.id = c.`user_id` SET c.`user_id` = NULL WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'transactions', c.id, concat('association_id -> associations ', c.`association_id`), JSON_OBJECT('id', c.`id`, 'activity_id', c.`activity_id`, 'amount', c.`amount`, 'association_id', c.`association_id`, 'category', c.`category`, 'category_id', c.`category_id`, 'commission_amount', c.`commission_amount`, 'cost_center', c.`cost_center`, 'created_at', c.`created_at`, 'created_by', c.`created_by`, 'date', c.`date`, 'description', c.`description`, 'event_id', c.`event_id`, 'fund_id', c.`fund_id`, 'inventory_item_id', c.`inventory_item_id`, 'is_renewal', c.`is_renewal`, 'is_verified', c.`is_verified`, 'membership_id', c.`membership_id`, 'net_amount', c.`net_amount`, 'payment_method', c.`payment_method`, 'project_id', c.`project_id`, 'quota_period', c.`quota_period`, 'receipt_path', c.`receipt_path`, 'reference_id', c.`reference_id`, 'renewal_year', c.`renewal_year`, 'type', c.`type`, 'updated_at', c.`updated_at`, 'user_id', c.`user_id`, 'verified_at', c.`verified_at`, 'verified_by', c.`verified_by`), 'V10'
FROM `transactions` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'transactions' AND pr.source = 'V10' AND pr.reason LIKE 'association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `transactions` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`membership_id`, 'membership_id -> user_associations', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `user_associations` p ON p.id = c.`membership_id` WHERE c.`membership_id` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `user_associations` p ON p.id = c.`membership_id` SET c.`membership_id` = NULL WHERE c.`membership_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`inventory_item_id`, 'inventory_item_id -> inventory_items', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `inventory_items` p ON p.id = c.`inventory_item_id` WHERE c.`inventory_item_id` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `inventory_items` p ON p.id = c.`inventory_item_id` SET c.`inventory_item_id` = NULL WHERE c.`inventory_item_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.`created_by`, 'created_by -> users', 'V10', 'OPEN', NULL
FROM `transactions` c LEFT JOIN `users` p ON p.id = c.`created_by` WHERE c.`created_by` IS NOT NULL AND p.id IS NULL;
UPDATE `transactions` c LEFT JOIN `users` p ON p.id = c.`created_by` SET c.`created_by` = NULL WHERE c.`created_by` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'DANGLING_REFERENCE', 'cash_register_entries', c.id, c.`created_by`, 'created_by -> users', 'V10', 'OPEN', NULL
FROM `cash_register_entries` c LEFT JOIN `users` p ON p.id = c.`created_by` WHERE c.`created_by` IS NOT NULL AND p.id IS NULL;
UPDATE `cash_register_entries` c LEFT JOIN `users` p ON p.id = c.`created_by` SET c.`created_by` = NULL WHERE c.`created_by` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'DANGLING_REFERENCE', 'cash_register_entries', c.id, c.`transaction_id`, 'transaction_id -> transactions', 'V10', 'OPEN', NULL
FROM `cash_register_entries` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
UPDATE `cash_register_entries` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` SET c.`transaction_id` = NULL WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'cash_register_entries', c.id, concat('cash_register_id -> cash_registers ', c.`cash_register_id`), JSON_OBJECT('id', c.`id`, 'amount', c.`amount`, 'cash_register_id', c.`cash_register_id`, 'created_at', c.`created_at`, 'created_by', c.`created_by`, 'description', c.`description`, 'payment_method', c.`payment_method`, 'receipt_number', c.`receipt_number`, 'time', c.`time`, 'transaction_id', c.`transaction_id`, 'type', c.`type`), 'V10'
FROM `cash_register_entries` c LEFT JOIN `cash_registers` p ON p.id = c.`cash_register_id` WHERE c.`cash_register_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'cash_register_entries' AND pr.source = 'V10' AND pr.reason LIKE 'cash_register_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `cash_register_entries` c LEFT JOIN `cash_registers` p ON p.id = c.`cash_register_id` WHERE c.`cash_register_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'event_participants', c.id, concat('event_id -> events ', c.`event_id`), JSON_OBJECT('id', c.`id`, 'amount_paid', c.`amount_paid`, 'check_in_time', c.`check_in_time`, 'guest_email', c.`guest_email`, 'guest_name', c.`guest_name`, 'invoice_id', c.`invoice_id`, 'notes', c.`notes`, 'payment_date', c.`payment_date`, 'payment_method', c.`payment_method`, 'payment_status', c.`payment_status`, 'registration_date', c.`registration_date`, 'status', c.`status`, 'event_id', c.`event_id`, 'user_id', c.`user_id`, 'coupon_id', c.`coupon_id`, 'coupon_code', c.`coupon_code`, 'original_amount', c.`original_amount`, 'discount_amount', c.`discount_amount`, 'amount_due', c.`amount_due`), 'V10'
FROM `event_participants` c LEFT JOIN `events` p ON p.id = c.`event_id` WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'event_participants' AND pr.source = 'V10' AND pr.reason LIKE 'event_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `event_participants` c LEFT JOIN `events` p ON p.id = c.`event_id` WHERE c.`event_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.`user_id`, 'user_id -> users', 'V10', 'OPEN', NULL
FROM `event_participants` c LEFT JOIN `users` p ON p.id = c.`user_id` WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
UPDATE `event_participants` c LEFT JOIN `users` p ON p.id = c.`user_id` SET c.`user_id` = NULL WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.`coupon_id`, 'coupon_id -> coupons', 'V10', 'OPEN', NULL
FROM `event_participants` c LEFT JOIN `coupons` p ON p.id = c.`coupon_id` WHERE c.`coupon_id` IS NOT NULL AND p.id IS NULL;
UPDATE `event_participants` c LEFT JOIN `coupons` p ON p.id = c.`coupon_id` SET c.`coupon_id` = NULL WHERE c.`coupon_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.`invoice_id`, 'invoice_id -> invoices', 'V10', 'OPEN', NULL
FROM `event_participants` c LEFT JOIN `invoices` p ON p.id = c.`invoice_id` WHERE c.`invoice_id` IS NOT NULL AND p.id IS NULL;
UPDATE `event_participants` c LEFT JOIN `invoices` p ON p.id = c.`invoice_id` SET c.`invoice_id` = NULL WHERE c.`invoice_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM inventory_items WHERE id = c.item_id), 'inventory_loans', c.id, concat('item_id -> inventory_items ', c.`item_id`), JSON_OBJECT('id', c.`id`, 'actual_return_date', c.`actual_return_date`, 'condition_on_loan', c.`condition_on_loan`, 'condition_on_return', c.`condition_on_return`, 'created_at', c.`created_at`, 'expected_return_date', c.`expected_return_date`, 'item_id', c.`item_id`, 'loan_date', c.`loan_date`, 'notes', c.`notes`, 'status', c.`status`, 'updated_at', c.`updated_at`, 'user_association_id', c.`user_association_id`), 'V10'
FROM `inventory_loans` c LEFT JOIN `inventory_items` p ON p.id = c.`item_id` WHERE c.`item_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'inventory_loans' AND pr.source = 'V10' AND pr.reason LIKE 'item_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `inventory_loans` c LEFT JOIN `inventory_items` p ON p.id = c.`item_id` WHERE c.`item_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM inventory_items WHERE id = c.item_id), 'DANGLING_REFERENCE', 'inventory_loans', c.id, c.`user_association_id`, 'user_association_id -> user_associations', 'V10', 'OPEN', NULL
FROM `inventory_loans` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `inventory_loans` c LEFT JOIN `user_associations` p ON p.id = c.`user_association_id` SET c.`user_association_id` = NULL WHERE c.`user_association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'journal_entries', c.id, concat('association_id -> associations ', c.`association_id`), JSON_OBJECT('id', c.`id`, 'association_id', c.`association_id`, 'created_at', c.`created_at`, 'date', c.`date`, 'description', c.`description`, 'reference_id', c.`reference_id`, 'transaction_id', c.`transaction_id`, 'updated_at', c.`updated_at`), 'V10'
FROM `journal_entries` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'journal_entries' AND pr.source = 'V10' AND pr.reason LIKE 'association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `journal_entries` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'journal_entries', c.id, c.`transaction_id`, 'transaction_id -> transactions', 'V10', 'OPEN', NULL
FROM `journal_entries` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
UPDATE `journal_entries` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` SET c.`transaction_id` = NULL WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM journal_entries WHERE id = c.journal_entry_id), 'journal_entry_lines', c.id, concat('account_id -> accounts ', c.`account_id`), JSON_OBJECT('id', c.`id`, 'credit', c.`credit`, 'debit', c.`debit`, 'description', c.`description`, 'account_id', c.`account_id`, 'journal_entry_id', c.`journal_entry_id`), 'V10'
FROM `journal_entry_lines` c LEFT JOIN `accounts` p ON p.id = c.`account_id` WHERE c.`account_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'journal_entry_lines' AND pr.source = 'V10' AND pr.reason LIKE 'account_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `journal_entry_lines` c LEFT JOIN `accounts` p ON p.id = c.`account_id` WHERE c.`account_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM journal_entries WHERE id = c.journal_entry_id), 'journal_entry_lines', c.id, concat('journal_entry_id -> journal_entries ', c.`journal_entry_id`), JSON_OBJECT('id', c.`id`, 'credit', c.`credit`, 'debit', c.`debit`, 'description', c.`description`, 'account_id', c.`account_id`, 'journal_entry_id', c.`journal_entry_id`), 'V10'
FROM `journal_entry_lines` c LEFT JOIN `journal_entries` p ON p.id = c.`journal_entry_id` WHERE c.`journal_entry_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'journal_entry_lines' AND pr.source = 'V10' AND pr.reason LIKE 'journal_entry_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `journal_entry_lines` c LEFT JOIN `journal_entries` p ON p.id = c.`journal_entry_id` WHERE c.`journal_entry_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'notifications', c.id, c.`association_id`, 'association_id -> associations', 'V10', 'RESOLVED', 'CLEARED'
FROM `notifications` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
UPDATE `notifications` c LEFT JOIN `associations` p ON p.id = c.`association_id` SET c.`association_id` = NULL WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'DANGLING_REFERENCE', 'notifications', c.id, c.`user_id`, 'user_id -> users', 'V10', 'RESOLVED', 'CLEARED'
FROM `notifications` c LEFT JOIN `users` p ON p.id = c.`user_id` WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
UPDATE `notifications` c LEFT JOIN `users` p ON p.id = c.`user_id` SET c.`user_id` = NULL WHERE c.`user_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT a.id FROM associations a WHERE a.id = c.association_id), 'payment_methods', c.id, concat('association_id -> associations ', c.`association_id`), JSON_OBJECT('id', c.`id`, 'association_id', c.`association_id`, 'configuration', c.`configuration`, 'created_at', c.`created_at`, 'fixed_commission', c.`fixed_commission`, 'has_commission', c.`has_commission`, 'is_active', c.`is_active`, 'name', c.`name`, 'percentage_commission', c.`percentage_commission`, 'type', c.`type`, 'updated_at', c.`updated_at`), 'V10'
FROM `payment_methods` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'payment_methods' AND pr.source = 'V10' AND pr.reason LIKE 'association_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `payment_methods` c LEFT JOIN `associations` p ON p.id = c.`association_id` WHERE c.`association_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'volunteer_expenses', c.id, concat('volunteer_id -> volunteers ', c.`volunteer_id`), JSON_OBJECT('id', c.`id`, 'amount', c.`amount`, 'created_at', c.`created_at`, 'description', c.`description`, 'expense_date', c.`expense_date`, 'receipt_path', c.`receipt_path`, 'shift_id', c.`shift_id`, 'status', c.`status`, 'transaction_id', c.`transaction_id`, 'updated_at', c.`updated_at`, 'volunteer_id', c.`volunteer_id`), 'V10'
FROM `volunteer_expenses` c LEFT JOIN `volunteers` p ON p.id = c.`volunteer_id` WHERE c.`volunteer_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT pr.association_id, 'PARKED_ROW', pr.table_name, pr.row_id, pr.id, pr.reason, 'V10' FROM parked_rows pr
WHERE pr.table_name = 'volunteer_expenses' AND pr.source = 'V10' AND pr.reason LIKE 'volunteer_id -> %'
  AND NOT EXISTS (SELECT 1 FROM data_review_items r WHERE r.kind = 'PARKED_ROW' AND r.related_id = pr.id);
DELETE c FROM `volunteer_expenses` c LEFT JOIN `volunteers` p ON p.id = c.`volunteer_id` WHERE c.`volunteer_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'DANGLING_REFERENCE', 'volunteer_expenses', c.id, c.`shift_id`, 'shift_id -> volunteer_shifts', 'V10', 'OPEN', NULL
FROM `volunteer_expenses` c LEFT JOIN `volunteer_shifts` p ON p.id = c.`shift_id` WHERE c.`shift_id` IS NOT NULL AND p.id IS NULL;
UPDATE `volunteer_expenses` c LEFT JOIN `volunteer_shifts` p ON p.id = c.`shift_id` SET c.`shift_id` = NULL WHERE c.`shift_id` IS NOT NULL AND p.id IS NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'DANGLING_REFERENCE', 'volunteer_expenses', c.id, c.`transaction_id`, 'transaction_id -> transactions', 'V10', 'OPEN', NULL
FROM `volunteer_expenses` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
UPDATE `volunteer_expenses` c LEFT JOIN `transactions` p ON p.id = c.`transaction_id` SET c.`transaction_id` = NULL WHERE c.`transaction_id` IS NOT NULL AND p.id IS NULL;
SET FOREIGN_KEY_CHECKS = 1;

-- 4. The keys, verified on every row.
ALTER TABLE `assemblies` ADD CONSTRAINT `fk_assemblies_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `inventory_items` ADD CONSTRAINT `fk_inventory_items_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `inventory_items` ADD CONSTRAINT `fk_inventory_items_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE SET NULL;
ALTER TABLE `payment_methods` ADD CONSTRAINT `fk_payment_methods_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `accounts` ADD CONSTRAINT `fk_accounts_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `accounts` ADD CONSTRAINT `fk_accounts_parent_account_id` FOREIGN KEY (`parent_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL;
ALTER TABLE `journal_entries` ADD CONSTRAINT `fk_journal_entries_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `journal_entries` ADD CONSTRAINT `fk_journal_entries_transaction_id` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE SET NULL;
ALTER TABLE `activity_schedules` ADD CONSTRAINT `fk_activity_schedules_activity_id` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`id`) ON DELETE CASCADE;
ALTER TABLE `volunteer_expenses` ADD CONSTRAINT `fk_volunteer_expenses_volunteer_id` FOREIGN KEY (`volunteer_id`) REFERENCES `volunteers` (`id`) ON DELETE CASCADE;
ALTER TABLE `volunteer_expenses` ADD CONSTRAINT `fk_volunteer_expenses_shift_id` FOREIGN KEY (`shift_id`) REFERENCES `volunteer_shifts` (`id`) ON DELETE SET NULL;
ALTER TABLE `volunteer_expenses` ADD CONSTRAINT `fk_volunteer_expenses_transaction_id` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE SET NULL;
ALTER TABLE `assembly_documents` ADD CONSTRAINT `fk_assembly_documents_assembly_id` FOREIGN KEY (`assembly_id`) REFERENCES `assemblies` (`id`) ON DELETE CASCADE;
ALTER TABLE `assembly_votes` ADD CONSTRAINT `fk_assembly_votes_assembly_id` FOREIGN KEY (`assembly_id`) REFERENCES `assemblies` (`id`) ON DELETE CASCADE;
ALTER TABLE `assembly_votes` ADD CONSTRAINT `fk_assembly_votes_motion_id` FOREIGN KEY (`motion_id`) REFERENCES `assembly_motions` (`id`) ON DELETE CASCADE;
ALTER TABLE `assembly_votes` ADD CONSTRAINT `fk_assembly_votes_user_association_id` FOREIGN KEY (`user_association_id`) REFERENCES `user_associations` (`id`) ON DELETE NO ACTION;
ALTER TABLE `assembly_participants` ADD CONSTRAINT `fk_assembly_participants_user_association_id` FOREIGN KEY (`user_association_id`) REFERENCES `user_associations` (`id`) ON DELETE NO ACTION;
ALTER TABLE `assembly_participants` ADD CONSTRAINT `fk_assembly_participants_proxy_receiver_id` FOREIGN KEY (`proxy_receiver_id`) REFERENCES `user_associations` (`id`) ON DELETE SET NULL;
ALTER TABLE `inventory_loans` ADD CONSTRAINT `fk_inventory_loans_user_association_id` FOREIGN KEY (`user_association_id`) REFERENCES `user_associations` (`id`) ON DELETE SET NULL;
ALTER TABLE `activity_instructors` ADD CONSTRAINT `fk_activity_instructors_user_association_id` FOREIGN KEY (`user_association_id`) REFERENCES `user_associations` (`id`) ON DELETE SET NULL;
ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoices_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE SET NULL;
ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoices_activity_id` FOREIGN KEY (`activity_id`) REFERENCES `activities` (`id`) ON DELETE SET NULL;
ALTER TABLE `activity_participants` ADD CONSTRAINT `fk_activity_participants_invoice_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE SET NULL;
ALTER TABLE `event_participants` ADD CONSTRAINT `fk_event_participants_invoice_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE SET NULL;
ALTER TABLE `transactions` ADD CONSTRAINT `fk_transactions_membership_id` FOREIGN KEY (`membership_id`) REFERENCES `user_associations` (`id`) ON DELETE SET NULL;
ALTER TABLE `transactions` ADD CONSTRAINT `fk_transactions_inventory_item_id` FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items` (`id`) ON DELETE SET NULL;
ALTER TABLE `transactions` ADD CONSTRAINT `fk_transactions_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_association_id` FOREIGN KEY (`association_id`) REFERENCES `associations` (`id`) ON DELETE CASCADE;
ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
