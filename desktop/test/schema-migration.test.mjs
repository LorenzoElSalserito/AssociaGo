import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('Upgrade schema preserves legacy votes, invoices, participants and loans', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files:
 if int(p.name.split('__')[0][1:]) <= 32: c.executescript(p.read_text())
c.executescript("""
INSERT INTO assembly_motions(id,assembly_id,title,votes_for,votes_against,votes_abstain,result) VALUES(7,1,'Decisione',8,2,1,'APPROVED');
INSERT INTO invoices(id,association_id,number,date,recipient_name,total_amount,status,pdf_path) VALUES(8,1,'2026-01','2026-01-01','Mario',125,'PAID','original.pdf');
INSERT INTO assembly_participants(id,assembly_id,member_id,is_present,user_association_id,notes) VALUES(9,1,21,1,21,'Preservare presenza');
INSERT INTO inventory_loans(id,item_id,member_id,loan_date,notes) VALUES(10,1,21,'2026-01-01','Preservare prestito');
""")
for p in files:
 if 32 < int(p.name.split('__')[0][1:]) <= 46: c.executescript(p.read_text())
assert c.execute('SELECT id,votes_in_favor,valid_votes,is_approved,result FROM assembly_motions').fetchone() == (7,8,11,1,'APPROVED')
assert c.execute('SELECT id,amount,issue_date,is_paid,file_path,total_amount FROM invoices').fetchone() == (8,125,'2026-01-01',1,'original.pdf',125)
assert c.execute('SELECT id,member_id,notes FROM assembly_participants').fetchone() == (9,21,'Preservare presenza')
assert c.execute('SELECT id,member_id,notes FROM inventory_loans').fetchone() == (10,21,'Preservare prestito')
c.execute("INSERT INTO assembly_participants(assembly_id,user_association_id,participation_type) VALUES(1,31,'PRESENT')")
c.execute("INSERT INTO inventory_loans(item_id,user_association_id,loan_date) VALUES(1,31,'2026-01-02')")
assert c.execute('SELECT count(*) FROM assembly_participants').fetchone()[0] == 2
assert c.execute('SELECT count(*) FROM inventory_loans').fetchone()[0] == 2
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V41 keeps cash registers, entries and ids while making opened_by RESTRICT', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files:
 if int(p.name.split('__')[0][1:]) <= 40: c.executescript(p.read_text())
c.executescript("""
INSERT INTO associations(id,name) VALUES(1,'A');
INSERT INTO users(id,first_name,last_name) VALUES(5,'U','X'),(6,'V','Y');
INSERT INTO cash_registers(id,association_id,date,opened_by,closed_by) VALUES(10,1,'2026-01-01',5,6),(12,1,'2026-01-02',5,NULL);
DELETE FROM cash_registers WHERE id=12;
INSERT INTO cash_register_entries(id,cash_register_id,amount,type,description,created_by) VALUES(30,10,5,'INCOME','x',6),(31,10,3,'EXPENSE','y',NULL);
DELETE FROM cash_register_entries WHERE id=31;
""")
for p in files:
 if int(p.name.split('__')[0][1:]) > 40: c.executescript(p.read_text())
assert c.execute('SELECT id,opened_by,closed_by FROM cash_registers').fetchall() == [(10,5,6)]
assert c.execute('SELECT id,cash_register_id,created_by FROM cash_register_entries').fetchall() == [(30,10,6)]
assert c.execute('PRAGMA foreign_key_check').fetchall() == []
try:
 c.execute('DELETE FROM users WHERE id=5'); raise SystemExit('opened_by must block deleting the user')
except sqlite3.IntegrityError: pass
c.execute('DELETE FROM users WHERE id=6')
assert c.execute('SELECT closed_by FROM cash_registers').fetchone() == (None,)
c.execute("INSERT INTO cash_registers(association_id,date,opened_by) VALUES(1,'2026-02-01',5)")
assert c.execute('SELECT max(id) FROM cash_registers').fetchone() == (13,), 'deleted ids must not be reused'
c.execute('DELETE FROM cash_registers WHERE id=10')
assert c.execute('SELECT count(*) FROM cash_register_entries').fetchone() == (0,)
assert c.execute("SELECT count(*) FROM sqlite_master WHERE name LIKE '%v41%' OR name LIKE '%_next'").fetchone() == (0,)
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V42 makes the audit log append-only and keeps it after the association is deleted', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files:
 if int(p.name.split('__')[0][1:]) <= 41: c.executescript(p.read_text())
c.executescript("""
INSERT INTO associations(id,name) VALUES(1,'Circolo Aurora');
INSERT INTO users(id,first_name,last_name) VALUES(5,'U','X');
INSERT INTO audit_log(id,association_id,user_id,action,entity_type,entity_id,description) VALUES
 (1,1,5,'CREATE','Member',9,'socio'),(2,NULL,NULL,'LOGIN','Session',NULL,NULL),(3,1,NULL,'UPDATE','Member',9,'x');
DELETE FROM audit_log WHERE id=3;
""")
for p in files:
 if int(p.name.split('__')[0][1:]) > 41: c.executescript(p.read_text())
assert c.execute('SELECT id,association_id,association_label,user_id FROM audit_log ORDER BY id').fetchall() == [(1,1,'Circolo Aurora',5),(2,None,None,None)]
def refused(sql):
 try:
  c.execute(sql); raise SystemExit('must be refused: ' + sql)
 except sqlite3.DatabaseError as e:
  assert 'append-only' in str(e), e
refused('DELETE FROM audit_log WHERE id=1')
refused("UPDATE audit_log SET description='changed' WHERE id=1")
refused('UPDATE audit_log SET user_id=7 WHERE id=2')
c.execute('DELETE FROM users WHERE id=5')
assert c.execute('SELECT user_id FROM audit_log WHERE id=1').fetchone() == (None,), 'deleting a person anonymises the entry'
c.execute('DELETE FROM associations WHERE id=1')
assert c.execute('SELECT association_id,association_label FROM audit_log WHERE id=1').fetchone() == (1,'Circolo Aurora'), 'the log outlives the association'
c.execute("INSERT INTO audit_log(association_id,action,entity_type,association_label) VALUES(NULL,'LOGIN','Session',NULL)")
assert c.execute('SELECT max(id) FROM audit_log').fetchone() == (4,), 'deleted ids must not be reused'
assert c.execute('PRAGMA foreign_key_check').fetchall() == []
assert c.execute("SELECT count(*) FROM sqlite_master WHERE name LIKE '%v42%' OR name LIKE '%_next'").fetchone() == (0,)
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V44 indexes every association scope and foreign key, and list queries use them', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files: c.executescript(p.read_text())
tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'flyway_schema_history'")]
missing = []
for t in tables:
  lead = {[r[2] for r in c.execute(f"PRAGMA index_info('{i[1]}')")][0] for i in c.execute(f"PRAGMA index_list('{t}')")}
  lead |= {col[1] for col in c.execute(f"PRAGMA table_info('{t}')") if col[5] == 1}
  cols = {col[1] for col in c.execute(f"PRAGMA table_info('{t}')")}
  wanted = ({'association_id'} & cols) | {fk[3] for fk in c.execute(f"PRAGMA foreign_key_list('{t}')")}
  missing += [f'{t}.{col}' for col in wanted - lead]
assert not missing, missing
plan = ' '.join(r[3] for r in c.execute("EXPLAIN QUERY PLAN SELECT * FROM transactions WHERE association_id=1 ORDER BY date"))
assert 'idx_transactions_association' in plan, plan
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V45 makes legacy NOT NULL columns nullable and keeps invoices, payments, instructors and ids', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files:
 if int(p.name.split('__')[0][1:]) <= 44: c.executescript(p.read_text())
c.executescript("""
INSERT INTO associations(id,name) VALUES(1,'A');
INSERT INTO users(id,first_name,last_name) VALUES(5,'U','X');
INSERT INTO activities(id,association_id,name) VALUES(3,1,'Corso');
INSERT INTO activity_instructors(id,activity_id,user_id) VALUES(40,3,5),(41,3,5);
DELETE FROM activity_instructors WHERE id=41;
INSERT INTO invoices(id,association_id,number,date,recipient_name,total_amount) VALUES(8,1,'2026-01','2026-01-01','Mario',125),(9,1,'2026-02','2026-01-02','Gina',5);
DELETE FROM invoices WHERE id=9;
INSERT INTO payments(id,invoice_id,amount,date) VALUES(70,8,125,'2026-01-03');
""")
for p in files:
 if int(p.name.split('__')[0][1:]) > 44: c.executescript(p.read_text())
assert c.execute('SELECT id,user_id FROM activity_instructors').fetchall() == [(40,5)]
assert c.execute('SELECT id,number,total_amount FROM invoices').fetchall() == [(8,'2026-01',125)]
assert c.execute('SELECT id,invoice_id,amount FROM payments').fetchall() == [(70,8,125)]
assert dict(c.execute("SELECT name,seq FROM sqlite_sequence WHERE name IN ('invoices','activity_instructors','payments')")) == {'invoices':9,'activity_instructors':41,'payments':70}
assert c.execute('PRAGMA foreign_key_check').fetchall() == []
c.execute("INSERT INTO activity_instructors(activity_id,first_name) VALUES(3,'Esterno')")
c.execute("INSERT INTO invoices(association_id,number,issue_date,amount,type) VALUES(1,'2026-03','2026-02-01',10,'OTHER')")
assert c.execute('SELECT max(id) FROM invoices').fetchone()[0] == 10
c.execute('DELETE FROM invoices WHERE id=8')
assert c.execute('SELECT count(*) FROM payments').fetchone()[0] == 0
assert c.execute("SELECT name FROM sqlite_master WHERE name LIKE '%v45%' OR name LIKE '%_next'").fetchall() == []
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V46 upgrades an existing database to one person registry and opens the members register without losing data', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p:int(p.name.split('__')[0][1:]))
for p in files:
 if int(p.name.split('__')[0][1:]) <= 45: c.executescript(p.read_text())
c.executescript("""
INSERT INTO associations(id,name) VALUES(1,'Circolo');
INSERT INTO users(id,first_name,last_name,tax_code,email,birth_date) VALUES
 (10,'Anna','Rossi','RSSNNA80A41H501U','anna@example.invalid','1980-01-01'),
 (11,'Bruno','Bianchi',NULL,'bruno@example.invalid',NULL),
 (12,'Carla','Neri','NRECRL75B42F205Z',NULL,'1975-02-02'),
 (13,'Carla','Neri',NULL,NULL,'1975-02-02');
INSERT INTO user_associations(id,user_id,association_id,status,join_date,membership_card_number) VALUES
 (100,10,1,'ACTIVE','2024-01-10','T-1'),(101,11,1,'RESIGNED','2023-05-01','T-2');
INSERT INTO members(id,first_name,last_name,fiscal_code,email) VALUES
 (1,'Anna','Rossi','rssnna80a41h501u ',NULL),
 (2,'Bruno','Bianchi',NULL,'BRUNO@example.invalid'),
 (3,'Dario','Verdi','VRDDRA70C03L219K',NULL),
 (4,'Dario','Verdi','VRDDRA70C03L219K','dario@example.invalid'),
 (5,'Elsa','Gialli',NULL,NULL),
 (10,'Omonimo','Diverso',NULL,NULL);
INSERT INTO activities(id,association_id,name) VALUES(7,1,'Corso');
INSERT INTO volunteers(id,member_id,skills) VALUES(20,3,'cucina'),(21,5,'grafica');
INSERT INTO volunteer_shifts(id,volunteer_id,activity_id,start_time,end_time) VALUES(30,20,7,'2026-01-01 10:00','2026-01-01 12:00');
INSERT INTO medical_certificates(id,member_id,association_id,status) VALUES(40,10,1,'VALID');
INSERT INTO member_consents(id,member_id,association_id,consent_type) VALUES(50,2,1,'PRIVACY');
INSERT INTO attendance_sessions(id,activity_id,date,instructor_id) VALUES(60,7,'2026-02-01',4);
INSERT INTO attendance_records(id,session_id,member_id) VALUES(61,60,5),(62,60,3),(63,60,4),(65,60,1);
INSERT INTO attendance_records(id,session_id,user_id) VALUES(64,60,10);
INSERT INTO assemblies(id,association_id,title,date,type,status) VALUES(70,1,'Assemblea','2025-04-01','ORDINARY','CLOSED');
INSERT INTO assembly_participants(id,assembly_id,member_id,user_association_id) VALUES(71,70,1,1);
""")
c.execute("INSERT INTO associations(id,name) VALUES(2,'Seconda')")
for p in files:
 if 45 < int(p.name.split('__')[0][1:]) <= 46: c.executescript(p.read_text())
q = lambda sql, *a: c.execute(sql, a).fetchall()
# Persons: only the tax code links automatically; everyone else becomes a person (merge is a manual fallback).
m = dict(q('SELECT member_id, user_id FROM member_user_map'))
rules = dict(q('SELECT member_id, match_rule FROM member_user_map'))
assert m[1] == 10 and rules[1] == 'TAX_CODE', (m, rules)
assert m[2] not in (10, 11, 12, 13) and rules[2] == 'CREATED', (m, rules)
assert set(rules.values()) <= {'TAX_CODE', 'CREATED'}
assert m[3] == m[4] and rules[3] == 'CREATED' and m[3] not in (10, 11, 12, 13)
assert m[5] not in (m[2], m[3], 10, 11, 12, 13)
assert q('SELECT tax_code FROM users WHERE id=?', m[3]) == [('VRDDRA70C03L219K',)]
assert q('SELECT count(*) FROM users') == [(8,)]
# Rows keep their ids and point to the person.
assert q('SELECT id, member_id, user_id, association_id FROM volunteers ORDER BY id') == [(20,3,m[3],1),(21,5,m[5],None)]
assert q('SELECT id, volunteer_id FROM volunteer_shifts') == [(30,20)]
assert q('SELECT member_id, user_id FROM medical_certificates') == [(10,10)]
assert q('SELECT member_id, user_id FROM member_consents') == [(2,m[2])]
assert q('SELECT instructor_id, instructor_user_id FROM attendance_sessions') == [(4,m[4])]
# One record per session and person: members 3 and 4 are the same person, and Anna (10) already had
# a record. The first moves, the others keep their legacy member id: nothing lost, no unique violation.
assert q('SELECT id, member_id, user_id FROM attendance_records ORDER BY id') == [(61,None,m[5]),(62,None,m[3]),(63,4,None),(64,None,10),(65,1,None)]
# Cases for the user to check.
kinds = sorted(k for (k,) in q("SELECT kind FROM data_review_items WHERE status='OPEN'"))
assert kinds == sorted(['PERSON_WITHOUT_MEMBERSHIP']*4 + ['POSSIBLE_DUPLICATE_PERSON']*2 +
  ['MEDICAL_CERTIFICATE_PERSON','VOLUNTEER_WITHOUT_ASSOCIATION','ASSEMBLY_PARTICIPANT_LEGACY_ID']), kinds
# Same email: proposed to the user, never linked on its own.
assert q("SELECT entity_id, related_id FROM data_review_items WHERE details LIKE 'EMAIL %'") == [(11, m[2])]
# The register opens with the existing memberships.
assert q("SELECT user_association_id, register_number, event, to_status, effective_date, last_name FROM membership_register ORDER BY id") == [
  (101,1,'ADMISSION','ACTIVE','2023-05-01','Bianchi'),(100,2,'ADMISSION','ACTIVE','2024-01-10','Rossi'),(101,1,'EXIT','RESIGNED',None,'Bianchi')]
# Then the database keeps it up to date in the same transaction.
c.execute("INSERT INTO user_associations(id,user_id,association_id,status,join_date) VALUES(102,12,1,'ACTIVE','2026-03-01')")
c.execute("UPDATE user_associations SET status='DECEASED', exit_date='2026-04-01', exit_reason='DECEASED' WHERE id=102")
c.execute("UPDATE user_associations SET last_renewal_date='2026-01-15', expiration_date='2026-12-31' WHERE id=100")
c.execute("UPDATE users SET last_name='Rossi Verdi' WHERE id=10")
c.execute("DELETE FROM user_associations WHERE id=100")
c.execute("UPDATE user_associations SET status='ACTIVE' WHERE id=101")
rows = q("SELECT user_association_id, register_number, event, from_status, to_status, effective_date, exit_reason, last_name FROM membership_register WHERE id > 3 ORDER BY id")
assert rows[0] == (102,3,'ADMISSION',None,'ACTIVE','2026-03-01',None,'Neri'), rows
assert rows[1] == (102,3,'EXIT','ACTIVE','DECEASED','2026-04-01','DECEASED','Neri'), rows
assert rows[2][:6] == (100,2,'RENEWAL','ACTIVE','ACTIVE','2026-01-15'), rows
assert rows[3][:3] == (100,2,'PERSON_DATA') and rows[3][7] == 'Rossi Verdi', rows
assert rows[4][:3] == (100,2,'EXIT') and rows[4][6] == 'REMOVED' and rows[4][7] == 'Rossi Verdi', rows
assert rows[5][:5] == (101,1,'REINSTATEMENT','RESIGNED','ACTIVE'), rows
for sql in ("UPDATE membership_register SET last_name='x'", 'DELETE FROM membership_register'):
  try: c.execute(sql); raise SystemExit('register changed: ' + sql)
  except sqlite3.IntegrityError as e: assert 'append-only' in str(e)
# An older AssociaGo still writes the legacy columns.
c.execute("INSERT INTO volunteers(member_id,skills) VALUES(3,'vecchia app')")
c.execute("INSERT INTO medical_certificates(member_id,association_id) VALUES(11,1)")
c.execute("INSERT INTO member_consents(member_id,association_id,consent_type) VALUES(1,1,'PRIVACY')")
c.execute("INSERT INTO members(first_name,last_name) VALUES('Nuovo','Legacy')")
assert c.execute('PRAGMA foreign_key_check').fetchall() == []
assert dict(q("SELECT name, seq FROM sqlite_sequence WHERE name IN ('volunteers','medical_certificates','member_consents','volunteer_shifts')")) == {'volunteers':22,'medical_certificates':41,'member_consents':51,'volunteer_shifts':30}
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});

test('V47 adds foreign keys and unique card numbers without losing rows: broken links go to the review, orphans are parked', () => {
  execFileSync('python3', ['-c', `
import sqlite3, pathlib, sys, json
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
files = sorted(pathlib.Path(sys.argv[1]).glob('V*.sql'), key=lambda p: int(p.name.split('__')[0][1:]))
for p in files:
    if int(p.name.split('__')[0][1:]) <= 46: c.executescript(p.read_text())
# A database written by older versions without foreign key enforcement: links to rows that are gone.
c.execute('PRAGMA foreign_keys=OFF')
c.executescript("""
INSERT INTO associations(id,name,slug) VALUES(1,'A','circolo'),(2,'B','circolo'),(3,'C','altro');
INSERT INTO users(id,first_name,last_name) VALUES(5,'Ada','Rossi'),(6,'Bruno','Neri'),(7,'Carla','Blu');
INSERT INTO user_associations(id,user_id,association_id,membership_card_number) VALUES(10,5,1,'T-1'),(11,6,1,'t-1 '),(12,7,1,''),(13,6,2,'T-1');
INSERT INTO assemblies(id,title,date,type,status,association_id) VALUES(20,'Ordinaria',1,'ORDINARY','DRAFT',1),(21,'Senza ente',1,'ORDINARY','DRAFT',0),(22,'Ente sparito',1,'ORDINARY','DRAFT',99);
INSERT INTO assembly_motions(id,assembly_id,title) VALUES(30,20,'Bilancio');
INSERT INTO assembly_votes(id,assembly_id,motion_id,user_association_id,vote) VALUES(40,20,30,10,'FOR'),(41,20,31,10,'FOR');
INSERT INTO assembly_participants(id,assembly_id,user_association_id,proxy_receiver_id,participation_type) VALUES(45,20,10,77,'PROXY');
INSERT INTO assembly_documents(id,assembly_id,name,type,file_path) VALUES(46,20,'Verbale','MINUTES','v.pdf');
INSERT INTO inventory_items(id,name,association_id,assigned_to) VALUES(50,'Tavolo',0,5),(51,'Sedia',1,404);
INSERT INTO inventory_loans(id,item_id,loan_date,user_association_id) VALUES(55,51,'2026-01-01',10);
INSERT INTO transactions(id,association_id,date,amount,type,membership_id,created_by,inventory_item_id) VALUES(60,1,'2026-01-01',10.5,'INCOME',999,5,51),(61,1,'2026-01-02',3,'EXPENSE',10,404,NULL);
INSERT INTO invoices(id,association_id,number,event_id) VALUES(65,1,'2026-1',888);
INSERT INTO payments(id,invoice_id,transaction_id,amount,date) VALUES(66,65,60,10.5,'2026-01-01');
INSERT INTO cash_registers(id,association_id,date,opened_by) VALUES(67,1,'2026-01-01',5);
INSERT INTO cash_register_entries(id,cash_register_id,transaction_id,amount,type,description) VALUES(68,67,60,10.5,'INCOME','Quota');
INSERT INTO accounts(id,association_id,code,name,type,parent_account_id) VALUES(70,1,'1','Cassa','ASSET',NULL),(71,1,'1.1','Contanti','ASSET',70),(72,1,'1.2','Orfano','ASSET',123),(73,99,'9','Ente sparito','ASSET',NULL);
INSERT INTO journal_entries(id,association_id,date,description,transaction_id) VALUES(75,1,'2026-01-01','Ok',60),(76,99,'2026-01-01','Ente sparito',NULL);
INSERT INTO journal_entry_lines(id,journal_entry_id,account_id,debit) VALUES(77,75,71,10.5),(78,76,73,1);
INSERT INTO volunteers(id,user_id,association_id) VALUES(80,5,1);
INSERT INTO volunteer_expenses(id,volunteer_id,expense_date,description,amount) VALUES(81,80,'2026-01-01','Treno',12),(82,404,'2026-01-01','Volontario sparito',7);
INSERT INTO activities(id,association_id,name) VALUES(85,1,'Yoga');
INSERT INTO activity_participants(id,activity_id,user_id,invoice_id) VALUES(86,85,5,404);
INSERT INTO activity_schedules(id,activity_id,day_of_week,start_time,end_time) VALUES(87,85,1,'10:00','11:00'),(88,404,1,'10:00','11:00');
INSERT INTO notifications(id,association_id,user_id,title,message,type) VALUES(90,1,404,'x','y','INFO');
INSERT INTO payment_methods(id,association_id,name,type) VALUES(95,1,'Contanti','CASH');
""")
c.execute('PRAGMA foreign_keys=ON')
before = {t: c.execute(f'SELECT * FROM {t} ORDER BY id').fetchall() for t in ['transactions', 'payments', 'cash_register_entries', 'assembly_motions', 'invoices', 'assemblies']}
schema = {t: [r[:4] for r in c.execute(f'PRAGMA table_info({t})')] for t in ['transactions', 'assemblies', 'invoices', 'payments', 'accounts']}
seq = dict(c.execute('SELECT name, seq FROM sqlite_sequence').fetchall())
for p in files:
    if int(p.name.split('__')[0][1:]) > 46: c.executescript(p.read_text())
assert c.execute('PRAGMA foreign_key_check').fetchall() == [], c.execute('PRAGMA foreign_key_check').fetchall()
assert c.execute('PRAGMA integrity_check').fetchone() == ('ok',)
# Columns and sequences unchanged; untouched rows identical.
for t, s in schema.items():
    assert [r[:4] for r in c.execute(f'PRAGMA table_info({t})')] == s, t
after_seq = dict(c.execute('SELECT name, seq FROM sqlite_sequence').fetchall())
assert {k: after_seq.get(k) for k in seq if k != 'data_review_items'} == {k: v for k, v in seq.items() if k != 'data_review_items'}, (seq, after_seq)
for t in ['payments', 'cash_register_entries', 'assembly_motions']:
    assert c.execute(f'SELECT * FROM {t} ORDER BY id').fetchall() == before[t], t
# Slug and card numbers.
assert c.execute('SELECT id, slug FROM associations ORDER BY id').fetchall() == [(1, 'circolo'), (2, 'circolo-2'), (3, 'altro')]
assert c.execute('SELECT id, membership_card_number FROM user_associations ORDER BY id').fetchall() == [(10, 'T-1'), (11, None), (12, None), (13, 'T-1')]
try:
    c.execute("UPDATE user_associations SET membership_card_number='T-1' WHERE id=12"); raise SystemExit('card numbers must be unique per association')
except sqlite3.IntegrityError: pass
try:
    c.execute("UPDATE associations SET slug='altro' WHERE id=1"); raise SystemExit('slugs must be unique')
except sqlite3.IntegrityError: pass
# Rows without a valid association: kept, association cleared, assign step.
assert c.execute('SELECT id, association_id FROM assemblies ORDER BY id').fetchall() == [(20, 1), (21, None), (22, None)]
assert c.execute('SELECT id, association_id, assigned_to FROM inventory_items ORDER BY id').fetchall() == [(50, None, 5), (51, 1, None)]
# Broken optional links cleared, old value kept in the review.
assert c.execute('SELECT id, membership_id, created_by, inventory_item_id FROM transactions ORDER BY id').fetchall() == [(60, None, 5, 51), (61, 10, None, None)]
assert c.execute('SELECT parent_account_id FROM accounts WHERE id IN (71, 72) ORDER BY id').fetchall() == [(70,), (None,)]
assert c.execute('SELECT event_id FROM invoices').fetchall() == [(None,)]
assert c.execute('SELECT proxy_receiver_id FROM assembly_participants').fetchall() == [(None,)]
review = c.execute("SELECT kind, entity_type, entity_id, related_id, association_id, status FROM data_review_items WHERE source='V47' ORDER BY kind, entity_type, entity_id").fetchall()
expected = [
    ('DANGLING_REFERENCE', 'accounts', 72, 123, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'activity_participants', 86, 404, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'assembly_participants', 45, 77, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'inventory_items', 51, 404, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'invoices', 65, 888, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'notifications', 90, 404, 1, 'RESOLVED'),
    ('DANGLING_REFERENCE', 'transactions', 60, 999, 1, 'OPEN'),
    ('DANGLING_REFERENCE', 'transactions', 61, 404, 1, 'OPEN'),
    ('DUPLICATE_CARD_NUMBER', 'UserAssociation', 11, 6, 1, 'OPEN'),
    ('PARKED_ROW', 'accounts', 73, None, None, 'OPEN'),
    ('PARKED_ROW', 'activity_schedules', 88, None, None, 'OPEN'),
    ('PARKED_ROW', 'assembly_votes', 41, None, 1, 'OPEN'),
    ('PARKED_ROW', 'journal_entries', 76, None, None, 'OPEN'),
    ('PARKED_ROW', 'journal_entry_lines', 78, None, None, 'OPEN'),
    ('PARKED_ROW', 'volunteer_expenses', 82, None, None, 'OPEN'),
    ('ROW_WITHOUT_ASSOCIATION', 'assemblies', 21, 0, None, 'OPEN'),
    ('ROW_WITHOUT_ASSOCIATION', 'assemblies', 22, 99, None, 'OPEN'),
    ('ROW_WITHOUT_ASSOCIATION', 'inventory_items', 50, 0, None, 'OPEN'),
]
got = [(k, e, i, None if k == 'PARKED_ROW' else r, a, s) for k, e, i, r, a, s in review]
assert got == expected, got
# Parked rows are whole: same values as before, and gone from their table.
parked = {(t, r): json.loads(d) for t, r, d in c.execute('SELECT table_name, row_id, data FROM parked_rows')}
assert parked[('assembly_votes', 41)] == {'id': 41, 'assembly_id': 20, 'motion_id': 31, 'user_association_id': 10, 'vote': 'FOR', 'notes': None, 'created_at': parked[('assembly_votes', 41)]['created_at']}
assert parked[('volunteer_expenses', 82)]['description'] == 'Volontario sparito'
assert c.execute('SELECT count(*) FROM assembly_votes').fetchone() == (1,)
assert c.execute("SELECT reason FROM parked_rows WHERE table_name='journal_entry_lines'").fetchone() == ('account_id -> accounts 73; journal_entry_id -> journal_entries 76; ',), c.execute("SELECT reason FROM parked_rows WHERE table_name='journal_entry_lines'").fetchone()
# Kept rows keep every other value.
assert [r for r in c.execute('SELECT * FROM transactions ORDER BY id')][0][2:5] == before['transactions'][0][2:5]
# New keys work: votes and attendance are minutes, a membership with them cannot be deleted.
try:
    c.execute('DELETE FROM user_associations WHERE id=10'); raise SystemExit('a membership with votes must not be deleted')
except sqlite3.IntegrityError: pass
c.execute('DELETE FROM assemblies WHERE id=20')
assert c.execute('SELECT count(*) FROM assembly_votes').fetchone() == (0,)
assert c.execute('SELECT count(*) FROM assembly_documents').fetchone() == (0,)
c.execute('DELETE FROM transactions WHERE id=60')
assert c.execute('SELECT transaction_id FROM payments').fetchone() == (None,)
assert c.execute('SELECT transaction_id FROM journal_entries WHERE id=75').fetchone() == (None,)
c.execute("INSERT INTO assemblies(title,date,type,status,association_id) VALUES('Nuova',1,'ORDINARY','DRAFT',1)")
assert c.execute('SELECT max(id) FROM assemblies').fetchone() == (23,), 'ids must not be reused'
print('V47 OK')
`, fileURLToPath(new URL('../../src/main/resources/db/migration', import.meta.url))]);
});
