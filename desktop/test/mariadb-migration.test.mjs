// MariaDB migration series (src/main/resources/db/mariadb) on a real server.
// Runs only when ASSOCIAGO_TEST_MARIADB names a client command as a JSON array, for example
//   ASSOCIAGO_TEST_MARIADB='["mysql","-h127.0.0.1","-uroot","-psecret"]'
// (CI job e2e-mariadb; locally any MariaDB 10.6+). Each test works in its own throwaway database.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const client = process.env.ASSOCIAGO_TEST_MARIADB ? JSON.parse(process.env.ASSOCIAGO_TEST_MARIADB) : null;
const skip = client ? false : 'ASSOCIAGO_TEST_MARIADB not set: no MariaDB server for this run';
const series = fileURLToPath(new URL('../../src/main/resources/db/mariadb', import.meta.url));
const versions = fs.readdirSync(series).filter(f => /^V\d+__.*\.sql$/.test(f))
  .sort((a, b) => Number(a.slice(1).split('__')[0]) - Number(b.slice(1).split('__')[0]));
const version = f => Number(f.slice(1).split('__')[0]);

function sql(database, statements) {
  return execFileSync(client[0], [...client.slice(1), '-N', '-B', ...(database ? [database] : [])],
    { input: statements, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trimEnd();
}
const rows = (database, query) => sql(database, query).split('\n').filter(Boolean).map(line => line.split('\t'));
function migrate(database, from, to) {
  for (const file of versions.filter(f => version(f) >= from && version(f) <= to)) {
    sql(database, fs.readFileSync(path.join(series, file), 'utf8'));
  }
}
async function withDatabase(callback) {
  const database = `associago_migtest_${process.pid}_${Date.now()}`;
  sql(null, `CREATE DATABASE ${database} CHARACTER SET utf8mb4;`);
  try { await callback(database); } finally { sql(null, `DROP DATABASE IF EXISTS ${database};`); }
}

// A database written before the keys existed: links to rows that are gone (same cases as the SQLite V47 test).
const ORPHANS = `
SET FOREIGN_KEY_CHECKS=0;
INSERT INTO associations(id,name,slug,email) VALUES(1,'A','circolo','a@example.invalid'),(2,'B','circolo','b@example.invalid'),(3,'C','altro','c@example.invalid');
INSERT INTO users(id,first_name,last_name) VALUES(5,'Ada','Rossi'),(6,'Bruno','Neri'),(7,'Carla','Blu');
INSERT INTO user_associations(id,user_id,association_id,membership_card_number,role,status) VALUES(10,5,1,'T-1','MEMBER','ACTIVE'),(11,6,1,'t-1 ','MEMBER','ACTIVE'),(12,7,1,'','MEMBER','ACTIVE'),(13,6,2,'T-1','MEMBER','ACTIVE');
INSERT INTO assemblies(id,title,date,type,status,association_id) VALUES(20,'Ordinaria',NOW(),'ORDINARY','DRAFT',1),(21,'Senza ente',NOW(),'ORDINARY','DRAFT',0),(22,'Ente sparito',NOW(),'ORDINARY','DRAFT',99);
INSERT INTO assembly_motions(id,assembly_id,title) VALUES(30,20,'Bilancio');
INSERT INTO assembly_votes(id,assembly_id,motion_id,user_association_id,vote) VALUES(40,20,30,10,'FOR'),(41,20,31,10,'FOR');
INSERT INTO assembly_participants(id,assembly_id,user_association_id,proxy_receiver_id,participation_type) VALUES(45,20,10,77,'PROXY');
INSERT INTO assembly_documents(id,assembly_id,name,type,file_path) VALUES(46,20,'Verbale','MINUTES','v.pdf');
INSERT INTO inventory_items(id,name,association_id,assigned_to) VALUES(50,'Tavolo',0,5),(51,'Sedia',1,404);
INSERT INTO inventory_loans(id,item_id,loan_date,status,user_association_id) VALUES(55,51,'2026-01-01','ACTIVE',10),(56,51,'2026-01-02','ACTIVE',999);
INSERT INTO transactions(id,association_id,date,amount,type,membership_id,created_by,inventory_item_id) VALUES(60,1,'2026-01-01',10.5,'INCOME',999,5,51),(61,1,'2026-01-02',3,'EXPENSE',10,404,NULL);
INSERT INTO invoices(id,association_id,number,amount,issue_date,type,event_id) VALUES(65,1,'2026-1',10.5,'2026-01-01','RECEIPT',888);
INSERT INTO cash_registers(id,association_id,date,opened_by,opening_balance) VALUES(67,1,'2026-01-01',5,0);
INSERT INTO cash_register_entries(id,cash_register_id,transaction_id,amount,type,description) VALUES(68,67,60,10.5,'INCOME','Quota');
INSERT INTO accounts(id,association_id,code,name,type,parent_account_id) VALUES(70,1,'1','Cassa','ASSET',NULL),(71,1,'1.1','Contanti','ASSET',70),(72,1,'1.2','Orfano','ASSET',123),(73,99,'9','Ente sparito','ASSET',NULL);
INSERT INTO journal_entries(id,association_id,date,description,transaction_id) VALUES(75,1,'2026-01-01','Ok',60),(76,99,'2026-01-01','Ente sparito',NULL);
INSERT INTO journal_entry_lines(id,journal_entry_id,account_id,debit,credit) VALUES(77,75,71,10.5,0),(78,76,73,1,0);
INSERT INTO volunteers(id,user_id,association_id) VALUES(80,5,1);
INSERT INTO volunteer_expenses(id,volunteer_id,expense_date,description,amount,status) VALUES(81,80,'2026-01-01','Treno',12,'PENDING'),(82,404,'2026-01-01','Volontario sparito',7,'PENDING');
INSERT INTO activities(id,association_id,name,cost) VALUES(85,1,'Yoga',0);
INSERT INTO activity_participants(id,activity_id,user_id,invoice_id,registration_date) VALUES(86,85,5,404,'2026-01-01');
INSERT INTO activity_schedules(id,activity_id,day_of_week,start_time,end_time) VALUES(87,85,1,'10:00','11:00'),(88,404,1,'10:00','11:00');
INSERT INTO notifications(id,association_id,user_id,title,message,type) VALUES(90,1,404,'x','y','INFO');
INSERT INTO payment_methods(id,association_id,name,type) VALUES(95,1,'Contanti','CASH');
SET FOREIGN_KEY_CHECKS=1;
`;

test('MariaDB: the whole series applies to an empty database', { skip }, () => withDatabase(async database => {
  migrate(database, 1, Infinity);
  assert.equal(rows(database, "SELECT count(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'parked_rows'")[0][0], '1');
}));

test('MariaDB V10 adds foreign keys and unique card numbers without losing rows, like SQLite V47', { skip }, () => withDatabase(async database => {
  migrate(database, 1, 9);
  sql(database, ORPHANS);
  migrate(database, 10, 10);

  // Every new key exists, so MariaDB checked every row when it was added.
  const keys = rows(database, "SELECT constraint_name, delete_rule FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE() AND constraint_name IN ('fk_assemblies_association_id','fk_inventory_loans_user_association_id','fk_assembly_votes_user_association_id','fk_notifications_user_id','fk_transactions_membership_id') ORDER BY constraint_name");
  assert.deepEqual(keys, [
    ['fk_assemblies_association_id', 'CASCADE'],
    ['fk_assembly_votes_user_association_id', 'NO ACTION'],
    ['fk_inventory_loans_user_association_id', 'SET NULL'],
    ['fk_notifications_user_id', 'CASCADE'],
    ['fk_transactions_membership_id', 'SET NULL'],
  ]);
  const added = [...fs.readFileSync(path.join(series, versions.find(f => version(f) === 10)), 'utf8').matchAll(/ADD CONSTRAINT `(fk_\w+)` FOREIGN KEY/g)].map(m => m[1]);
  assert.ok(added.length >= 29, `only ${added.length} keys in V10`);
  assert.equal(rows(database, `SELECT count(*) FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE() AND constraint_name IN (${added.map(n => `'${n}'`).join(',')})`)[0][0], String(added.length));

  // Slugs and card numbers.
  assert.deepEqual(rows(database, 'SELECT id, slug FROM associations ORDER BY id'), [['1', 'circolo'], ['2', 'circolo-2'], ['3', 'altro']]);
  assert.deepEqual(rows(database, 'SELECT id, coalesce(membership_card_number, "-") FROM user_associations ORDER BY id'),
    [['10', 'T-1'], ['11', '-'], ['12', '-'], ['13', 'T-1']]);
  assert.throws(() => sql(database, "UPDATE user_associations SET membership_card_number = 'T-1' WHERE id = 12;"), /Duplicate entry/);
  assert.throws(() => sql(database, "UPDATE associations SET slug = 'altro' WHERE id = 1;"), /Duplicate entry/);

  // Rows without a valid association: kept, association cleared, assign step (as on SQLite).
  assert.deepEqual(rows(database, 'SELECT id, coalesce(association_id, "-") FROM assemblies ORDER BY id'), [['20', '1'], ['21', '-'], ['22', '-']]);
  assert.deepEqual(rows(database, 'SELECT id, coalesce(association_id, "-"), coalesce(assigned_to, "-") FROM inventory_items ORDER BY id'), [['50', '-', '5'], ['51', '1', '-']]);
  // Broken optional links cleared; the loan of a membership that is gone stays, unlinked.
  assert.deepEqual(rows(database, 'SELECT id, coalesce(membership_id, "-"), coalesce(created_by, "-"), coalesce(inventory_item_id, "-") FROM transactions ORDER BY id'),
    [['60', '-', '5', '51'], ['61', '10', '-', '-']]);
  assert.deepEqual(rows(database, 'SELECT id, coalesce(user_association_id, "-") FROM inventory_loans ORDER BY id'), [['55', '10'], ['56', '-']]);
  assert.deepEqual(rows(database, 'SELECT id, coalesce(user_id, "-") FROM notifications'), [['90', '-']]);

  const review = rows(database, "SELECT kind, entity_type, entity_id, IF(kind = 'PARKED_ROW', '-', related_id), coalesce(association_id, '-'), status FROM data_review_items WHERE source = 'V10' ORDER BY kind, entity_type, entity_id");
  assert.deepEqual(review, [
    ['DANGLING_REFERENCE', 'accounts', '72', '123', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'activity_participants', '86', '404', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'assembly_participants', '45', '77', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'inventory_items', '51', '404', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'inventory_loans', '56', '999', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'invoices', '65', '888', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'notifications', '90', '404', '1', 'RESOLVED'],
    ['DANGLING_REFERENCE', 'transactions', '60', '999', '1', 'OPEN'],
    ['DANGLING_REFERENCE', 'transactions', '61', '404', '1', 'OPEN'],
    ['DUPLICATE_CARD_NUMBER', 'UserAssociation', '11', '6', '1', 'OPEN'],
    ['PARKED_ROW', 'accounts', '73', '-', '-', 'OPEN'],
    ['PARKED_ROW', 'activity_schedules', '88', '-', '-', 'OPEN'],
    ['PARKED_ROW', 'assembly_votes', '41', '-', '1', 'OPEN'],
    ['PARKED_ROW', 'journal_entries', '76', '-', '-', 'OPEN'],
    ['PARKED_ROW', 'journal_entry_lines', '78', '-', '-', 'OPEN'],
    ['PARKED_ROW', 'volunteer_expenses', '82', '-', '-', 'OPEN'],
    ['ROW_WITHOUT_ASSOCIATION', 'assemblies', '21', '0', '-', 'OPEN'],
    ['ROW_WITHOUT_ASSOCIATION', 'assemblies', '22', '99', '-', 'OPEN'],
    ['ROW_WITHOUT_ASSOCIATION', 'inventory_items', '50', '0', '-', 'OPEN'],
  ]);
  // Parked rows are whole and gone from their table; each review step points at its parked row.
  const vote = JSON.parse(rows(database, "SELECT data FROM parked_rows WHERE table_name = 'assembly_votes' AND row_id = 41")[0][0]);
  assert.deepEqual({ ...vote, created_at: null }, { id: 41, assembly_id: 20, motion_id: 31, user_association_id: 10, vote: 'FOR', notes: null, created_at: null });
  assert.equal(JSON.parse(rows(database, "SELECT data FROM parked_rows WHERE table_name = 'volunteer_expenses'")[0][0]).description, 'Volontario sparito');
  assert.equal(rows(database, "SELECT count(*) FROM data_review_items r JOIN parked_rows p ON p.id = r.related_id AND p.table_name = r.entity_type AND p.row_id = r.entity_id WHERE r.kind = 'PARKED_ROW'")[0][0], '6');
  assert.equal(rows(database, 'SELECT count(*) FROM assembly_votes')[0][0], '1');

  // The keys work: votes and attendance are minutes; cascades and clearing as on SQLite.
  assert.throws(() => sql(database, 'DELETE FROM user_associations WHERE id = 10;'), /foreign key constraint fails/);
  sql(database, "INSERT INTO transactions(id,association_id,date,amount,type,membership_id) VALUES(62,1,'2026-01-03',5,'INCOME',12); DELETE FROM user_associations WHERE id = 12;");
  assert.deepEqual(rows(database, 'SELECT coalesce(membership_id, "-") FROM transactions WHERE id = 62'), [['-']]);
  sql(database, 'DELETE FROM assemblies WHERE id = 20;');
  assert.equal(rows(database, 'SELECT count(*) FROM assembly_votes')[0][0], '0');
  assert.equal(rows(database, 'SELECT count(*) FROM assembly_documents')[0][0], '0');
}));

// B-19 / S-11: SQLite and MariaDB describe the same schema. The differences below are known and
// deliberate; any other one (a table, a column, a NOT NULL, a delete rule) fails the test.
const KNOWN = {
  // Orphan tables of the SQLite series, never in MariaDB (S-10; evaluation in BACKEND_SCHEMA §9.6).
  sqliteOnlyTables: ['association_db_configs', 'association_settings', 'coupon_usage_log', 'deletion_log', 'event_costs', 'payments', 'transaction_categories'],
  // Legacy columns kept on SQLite with their data (no migration drops a column), not mapped by any entity.
  sqliteOnlyColumns: ['activity_instructors.role', 'activity_instructors.user_id', 'activity_participants.payment_status', 'activity_participants.status',
    'assemblies.minutes', 'assembly_motions.result', 'assembly_motions.votes_for', 'assembly_participants.is_present', 'assembly_participants.member_id',
    'assembly_participants.proxy_member_id', 'associations.logo_path', 'associations.notes', 'inventory_items.condition', 'inventory_loans.member_id',
    'invoices.date', 'invoices.pdf_path', 'invoices.recipient_address', 'invoices.recipient_email', 'invoices.recipient_name', 'invoices.recipient_tax_code',
    'invoices.status', 'invoices.total_amount', 'invoices.user_id'],
  // NOT NULL on one side only. The entity writes the value either way (EntitySchemaDriftTests);
  // tightening a side would need a rebuild or a backfill of existing rows (BACKEND_SCHEMA §9.7).
  notNullOnlyOnMariaDb: ['activities.cost', 'activity_costs.category', 'activity_costs.incurred_date', 'activity_participants.registration_date',
    'assembly_participants.user_association_id', 'association_deadlines.recurring', 'associations.email', 'budgets.status', 'data_review_items.created_at',
    'event_participants.payment_status', 'event_participants.status', 'fiscal_year_closures.status', 'inventory_loans.status', 'invoices.amount',
    'invoices.issue_date', 'invoices.type', 'member_consents.granted', 'member_user_map.mapped_at',
    'membership_register.recorded_at', 'person_merges.merged_at', 'user_associations.role', 'user_associations.status'],
  notNullOnlyOnSqlite: ['annual_balance_lines.amount', 'assemblies.date', 'assemblies.status', 'assemblies.title', 'assemblies.type',
    'attendance_records.session_id', 'attendance_sessions.activity_id', 'attendance_sessions.date', 'events.association_id', 'events.name',
    'events.start_datetime', 'inventory_items.name', 'members.first_name', 'members.last_name', 'volunteer_shifts.end_time',
    'volunteer_shifts.start_time', 'volunteer_shifts.volunteer_id'],
  // Keys only on SQLite: their column or target exists only there (legacy columns, orphan tables).
  sqliteOnlyKeys: ['activity_instructors.user_id', 'annual_balance_lines.category_id', 'assembly_participants.member_id',
    'assembly_participants.proxy_member_id', 'budget_lines.category_id', 'inventory_loans.member_id', 'invoices.user_id', 'transactions.category_id'],
};

function sqliteSchema() {
  const migrations = fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url));
  return JSON.parse(execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys, json
c = sqlite3.connect(':memory:')
for p in sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p: int(p.name.split('__')[0][1:])):
    c.executescript(p.read_text())
out = {}
for (t,) in c.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'flyway_schema_history'"):
    out[t] = {'columns': {r[1]: bool(r[3]) or bool(r[5]) for r in c.execute('PRAGMA table_info(' + t + ')')},
              'keys': {r[3]: [r[2], r[6]] for r in c.execute('PRAGMA foreign_key_list(' + t + ')')}}
print(json.dumps(out))
`, migrations], { encoding: 'utf8' }));
}

function mariadbSchema(database) {
  const out = {};
  for (const [t, c, nullable] of rows(database, "SELECT table_name, column_name, is_nullable FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name <> 'flyway_schema_history'")) {
    (out[t] ??= { columns: {}, keys: {} }).columns[c] = nullable === 'NO' || c === 'id';
  }
  for (const [t, c, target, rule] of rows(database, 'SELECT k.table_name, k.column_name, k.referenced_table_name, r.delete_rule FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name WHERE k.table_schema = DATABASE() AND k.referenced_table_name IS NOT NULL')) {
    out[t].keys[c] = [target, rule];
  }
  return out;
}

test('MariaDB V21 lets notes and descriptions be longer than 255 characters, and keeps those already there', { skip }, () => withDatabase(async database => {
  migrate(database, 1, 20);
  const long = 'à'.repeat(3000);
  sql(database, "INSERT INTO associations(id,name,slug,email) VALUES(1,'A','a','a@example.invalid'); INSERT INTO events(id,association_id,name,description) VALUES(1,1,'Festa','Già scritta');");
  assert.throws(() => sql(database, `SET sql_mode='STRICT_ALL_TABLES'; UPDATE events SET description = '${long}' WHERE id = 1;`), /Data too long/);
  const required = () => rows(database, "SELECT table_name, column_name, is_nullable FROM information_schema.columns WHERE table_schema = DATABASE() AND column_name IN ('description','message','notes','skills','error_message','schedule_details','availability') ORDER BY 1, 2");
  const before = required();
  migrate(database, 21, 21);
  assert.deepEqual(required(), before, 'what was required still is, and nothing else');
  assert.deepEqual(rows(database, 'SELECT description FROM events'), [['Già scritta']]);
  sql(database, `UPDATE events SET description = '${long}' WHERE id = 1;`);
  assert.equal(rows(database, 'SELECT char_length(description) FROM events')[0][0], '3000');
  assert.deepEqual(rows(database, "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND data_type = 'varchar' AND character_maximum_length = 255 AND column_name IN ('description','message','notes','skills','error_message','schedule_details','availability')"), []);
}));

test('MariaDB and SQLite series describe the same schema, apart from the known differences', { skip }, () => withDatabase(async database => {
  migrate(database, 1, Infinity);
  const lite = sqliteSchema();
  const maria = mariadbSchema(database);
  const found = { sqliteOnlyTables: [], sqliteOnlyColumns: [], notNullOnlyOnMariaDb: [], notNullOnlyOnSqlite: [], sqliteOnlyKeys: [], other: [] };
  // SQLite treats NO ACTION and RESTRICT alike at the end of a statement; MariaDB checks both at once.
  const rule = r => (r === 'NO ACTION' ? 'RESTRICT' : r);
  for (const t of Object.keys(maria)) if (!lite[t]) found.other.push(`table only on MariaDB: ${t}`);
  for (const [t, table] of Object.entries(lite)) {
    if (!maria[t]) { found.sqliteOnlyTables.push(t); continue; }
    for (const c of Object.keys(maria[t].columns)) if (!(c in table.columns)) found.other.push(`column only on MariaDB: ${t}.${c}`);
    for (const [c, notNull] of Object.entries(table.columns)) {
      if (!(c in maria[t].columns)) { found.sqliteOnlyColumns.push(`${t}.${c}`); continue; }
      if (notNull && !maria[t].columns[c]) found.notNullOnlyOnSqlite.push(`${t}.${c}`);
      if (!notNull && maria[t].columns[c]) found.notNullOnlyOnMariaDb.push(`${t}.${c}`);
    }
    for (const [c, [target, onDelete]] of Object.entries(table.keys)) {
      const other = maria[t].keys[c];
      if (!other) found.sqliteOnlyKeys.push(`${t}.${c}`);
      else if (other[0] !== target || rule(other[1]) !== rule(onDelete)) found.other.push(`key ${t}.${c}: SQLite ${target} ${onDelete}, MariaDB ${other[0]} ${other[1]}`);
    }
    for (const c of Object.keys(maria[t].keys)) if (!table.keys[c]) found.other.push(`key only on MariaDB: ${t}.${c}`);
  }
  for (const list of Object.values(found)) list.sort();
  assert.deepEqual(found, { ...Object.fromEntries(Object.entries(KNOWN).map(([k, v]) => [k, [...v].sort()])), other: [] });
}));
