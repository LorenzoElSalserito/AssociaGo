-- MariaDB side of SQLite V46 (ADR-015 / B-14): one person registry, review
-- queue, person merges and the legal members register. Additive only: members
-- and the legacy member_id columns stay, so an older AssociaGo keeps working.
-- InnoDB foreign-key actions do not fire triggers: a person deletion records the
-- exit of each membership from a trigger on users, before the cascade.
-- Not yet run on a real MariaDB server (WORKFLOW §6.3).

create table data_review_items (
    id bigint not null auto_increment primary key,
    association_id bigint null,
    kind varchar(64) not null,
    entity_type varchar(64) not null,
    entity_id bigint null,
    related_id bigint null,
    details text null,
    status varchar(16) not null default 'OPEN',
    resolution text null,
    source varchar(16) null,
    created_at datetime(6) not null default current_timestamp(6),
    resolved_at datetime(6) null,
    key idx_data_review_items_association (association_id, status)
) engine=InnoDB;

create table person_merges (
    id bigint not null auto_increment primary key,
    association_id bigint null,
    survivor_user_id bigint not null,
    merged_user_id bigint not null,
    snapshot text null,
    merged_at datetime(6) not null default current_timestamp(6),
    key idx_person_merges_survivor (survivor_user_id),
    key idx_person_merges_association (association_id)
) engine=InnoDB;

alter table users add column legacy_member_id bigint null;
create table member_user_map (
    member_id bigint not null primary key,
    user_id bigint not null,
    match_rule varchar(16) not null,
    mapped_at datetime(6) not null default current_timestamp(6)
) engine=InnoDB;

insert into member_user_map (member_id, user_id, match_rule)
select m.id, u.id, 'TAX_CODE' from members m join users u on upper(trim(u.tax_code)) = upper(trim(m.fiscal_code))
where trim(coalesce(m.fiscal_code, '')) <> '';

-- No other automatic link (ADR-015 §2): shared email or name is not proof of identity.
insert into users (first_name, last_name, tax_code, email, phone, birth_date, address, legacy_member_id)
select coalesce(m.first_name, ''), coalesce(m.last_name, ''), nullif(upper(trim(m.fiscal_code)), ''),
       m.email, m.phone, m.birth_date, m.address, m.id
from members m
where m.id not in (select member_id from member_user_map)
  and (trim(coalesce(m.fiscal_code, '')) = ''
       or m.id = (select min(m2.id) from members m2
                  where upper(trim(m2.fiscal_code)) = upper(trim(m.fiscal_code))
                    and m2.id not in (select member_id from member_user_map)))
order by m.id;
insert into member_user_map (member_id, user_id, match_rule)
select m.id, u.id, 'CREATED' from members m join users u on u.legacy_member_id = m.id
where m.id not in (select member_id from member_user_map);
insert into member_user_map (member_id, user_id, match_rule)
select m.id, u.id, 'CREATED' from members m
join users u on u.legacy_member_id is not null and upper(trim(u.tax_code)) = upper(trim(m.fiscal_code))
where m.id not in (select member_id from member_user_map) and trim(coalesce(m.fiscal_code, '')) <> '';

insert into data_review_items (kind, entity_type, entity_id, related_id, details, source)
select 'POSSIBLE_DUPLICATE_PERSON', 'User', o.id, c.id, concat('EMAIL ', lower(trim(c.email))), 'V9'
from users c join users o on o.id <> c.id and lower(trim(o.email)) = lower(trim(c.email))
where c.legacy_member_id is not null and trim(coalesce(c.email, '')) <> ''
  and (o.legacy_member_id is null or o.id < c.id);
insert into data_review_items (kind, entity_type, entity_id, related_id, details, source)
select 'PERSON_WITHOUT_MEMBERSHIP', 'User', u.id, u.legacy_member_id, concat(u.last_name, ' ', u.first_name), 'V9'
from users u where u.legacy_member_id is not null;

-- Person columns; legacy member_id becomes optional and loses its foreign key.
alter table volunteers drop foreign key fk_volunteers_member_id;
alter table volunteers add column user_id bigint null, add column association_id bigint null;
alter table volunteers add constraint fk_volunteers_user_id foreign key (user_id) references users (id) on delete cascade;
alter table volunteers add constraint fk_volunteers_association_id foreign key (association_id) references associations (id) on delete cascade;
alter table medical_certificates drop foreign key fk_medical_certificates_member_id;
alter table medical_certificates modify member_id bigint null, add column user_id bigint null;
alter table medical_certificates add constraint fk_medical_certificates_user_id foreign key (user_id) references users (id) on delete cascade;
alter table member_consents drop foreign key fk_member_consents_member_id;
alter table member_consents modify member_id bigint null, add column user_id bigint null;
alter table member_consents add constraint fk_member_consents_user_id foreign key (user_id) references users (id) on delete cascade;
alter table attendance_sessions add column instructor_user_id bigint null;
alter table attendance_sessions add constraint fk_attendance_sessions_instructor_user_id foreign key (instructor_user_id) references users (id) on delete set null;

update volunteers v join member_user_map map on map.member_id = v.member_id set v.user_id = map.user_id;
update member_consents c join member_user_map map on map.member_id = c.member_id set c.user_id = map.user_id;
update medical_certificates mc set mc.user_id = case
    when exists (select 1 from users u where u.id = mc.member_id) then mc.member_id
    else (select map.user_id from member_user_map map where map.member_id = mc.member_id) end
where mc.member_id is not null;
insert into data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
select mc.association_id, 'MEDICAL_CERTIFICATE_PERSON', 'MedicalCertificate', mc.id, mc.user_id,
       concat(u.last_name, ' ', u.first_name, ' / ', coalesce(m.last_name, ''), ' ', coalesce(m.first_name, '')), 'V9'
from medical_certificates mc join users u on u.id = mc.user_id join members m on m.id = mc.member_id
where lower(trim(u.last_name)) <> lower(trim(coalesce(m.last_name, ''))) or lower(trim(u.first_name)) <> lower(trim(coalesce(m.first_name, '')));
-- One record per session and person: only the first legacy record moves, and only
-- when the person has none in that session yet; the others keep their member id.
update attendance_records r
    join member_user_map map on map.member_id = r.member_id
    join (select min(r2.id) as id from attendance_records r2 join member_user_map m2 on m2.member_id = r2.member_id
          group by r2.session_id, m2.user_id) firsts on firsts.id = r.id
    left join attendance_records existing on existing.session_id = r.session_id and existing.user_id = map.user_id
set r.user_id = map.user_id, r.member_id = null
where existing.id is null;
update attendance_sessions s join member_user_map map on map.member_id = s.instructor_id set s.instructor_user_id = map.user_id;

update volunteers v set v.association_id = (
    select coalesce(a.association_id, e.association_id)
    from volunteer_shifts s left join activities a on a.id = s.activity_id left join events e on e.id = s.event_id
    where s.volunteer_id = v.id and coalesce(a.association_id, e.association_id) is not null
    order by s.id limit 1)
where v.association_id is null;
update volunteers set association_id = (select min(id) from associations)
where association_id is null and (select count(*) from associations) = 1;
insert into data_review_items (kind, entity_type, entity_id, related_id, details, source)
select 'VOLUNTEER_WITHOUT_ASSOCIATION', 'Volunteer', v.id, v.user_id, coalesce(concat(u.last_name, ' ', u.first_name), ''), 'V9'
from volunteers v left join users u on u.id = v.user_id where v.association_id is null;
insert into data_review_items (kind, entity_type, entity_id, related_id, details, source)
select 'POSSIBLE_DUPLICATE_PERSON', 'User', a.id, b.id, concat(a.last_name, ' ', a.first_name, ' ', a.birth_date), 'V9'
from users a join users b on b.id > a.id
     and lower(trim(a.last_name)) = lower(trim(b.last_name)) and lower(trim(a.first_name)) = lower(trim(b.first_name))
     and a.birth_date is not null and a.birth_date = b.birth_date
where not exists (select 1 from data_review_items d where d.kind = 'POSSIBLE_DUPLICATE_PERSON'
                  and ((d.entity_id = a.id and d.related_id = b.id) or (d.entity_id = b.id and d.related_id = a.id)));

alter table user_associations add column exit_date date null, add column exit_reason varchar(500) null;

create table membership_register (
    id bigint not null auto_increment primary key,
    association_id bigint not null,
    user_association_id bigint null,
    user_id bigint null,
    register_number int null,
    event varchar(16) not null,
    from_status varchar(32) null,
    to_status varchar(32) null,
    effective_date date null,
    exit_reason varchar(500) null,
    last_name varchar(255) null,
    first_name varchar(255) null,
    tax_code varchar(255) null,
    birth_date date null,
    card_number varchar(255) null,
    note varchar(32) null,
    recorded_at datetime(6) not null default utc_timestamp(6),
    key idx_membership_register_association (association_id, register_number),
    key idx_membership_register_membership (user_association_id)
) engine=InnoDB;

insert into membership_register (association_id, user_association_id, user_id, register_number, event, to_status,
                                 effective_date, last_name, first_name, tax_code, birth_date, card_number, note)
select ua.association_id, ua.id, ua.user_id,
       row_number() over (partition by ua.association_id order by coalesce(ua.join_date, ua.created_at), ua.id),
       'ADMISSION', 'ACTIVE', ua.join_date, u.last_name, u.first_name, u.tax_code, u.birth_date,
       ua.membership_card_number, 'MIGRATION'
from user_associations ua join users u on u.id = ua.user_id;
insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                 to_status, last_name, first_name, tax_code, birth_date, card_number, note)
select r.association_id, r.user_association_id, r.user_id, r.register_number,
       case when ua.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then 'EXIT' else 'STATUS_CHANGE' end,
       'ACTIVE', ua.status, r.last_name, r.first_name, r.tax_code, r.birth_date, r.card_number, 'MIGRATION'
from membership_register r join user_associations ua on ua.id = r.user_association_id
where r.event = 'ADMISSION' and coalesce(ua.status, 'ACTIVE') <> 'ACTIVE';

create trigger membership_register_admission after insert on user_associations for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, to_status,
                                     effective_date, last_name, first_name, tax_code, birth_date, card_number)
    select new.association_id, new.id, new.user_id,
           (select coalesce(max(r.register_number), 0) + 1 from membership_register r where r.association_id = new.association_id),
           'ADMISSION', new.status, coalesce(new.join_date, utc_date()),
           u.last_name, u.first_name, u.tax_code, u.birth_date, new.membership_card_number
    from users u where u.id = new.user_id;

create trigger membership_register_status after update on user_associations for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, exit_reason, last_name, first_name, tax_code, birth_date, card_number)
    select new.association_id, new.id, new.user_id,
           (select r.register_number from membership_register r where r.user_association_id = new.id order by r.id limit 1),
           case when new.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then 'EXIT'
                when old.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then 'REINSTATEMENT'
                else 'STATUS_CHANGE' end,
           old.status, new.status,
           case when new.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then coalesce(new.exit_date, utc_date()) else utc_date() end,
           case when new.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then coalesce(new.exit_reason, new.status) end,
           u.last_name, u.first_name, u.tax_code, u.birth_date, new.membership_card_number
    from users u where u.id = new.user_id and not (old.status <=> new.status);

create trigger membership_register_renewal after update on user_associations for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    select new.association_id, new.id, new.user_id,
           (select r.register_number from membership_register r where r.user_association_id = new.id order by r.id limit 1),
           'RENEWAL', new.status, new.status, new.last_renewal_date,
           u.last_name, u.first_name, u.tax_code, u.birth_date, new.membership_card_number
    from users u
    where u.id = new.user_id and new.last_renewal_date is not null and not (old.last_renewal_date <=> new.last_renewal_date);

-- A merge moves a membership to the surviving person.
create trigger membership_register_person_moved after update on user_associations for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number, note)
    select new.association_id, new.id, new.user_id,
           (select r.register_number from membership_register r where r.user_association_id = new.id order by r.id limit 1),
           'PERSON_DATA', new.status, new.status, utc_date(),
           u.last_name, u.first_name, u.tax_code, u.birth_date, new.membership_card_number, 'MERGE'
    from users u where u.id = new.user_id and not (old.user_id <=> new.user_id);

create trigger membership_register_removed after delete on user_associations for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     effective_date, exit_reason, last_name, first_name, tax_code, birth_date, card_number)
    select old.association_id, old.id, old.user_id, r.register_number,
           case when old.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then 'REMOVED' else 'EXIT' end,
           old.status, coalesce(old.exit_date, utc_date()),
           case when old.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then coalesce(old.exit_reason, old.status) else 'REMOVED' end,
           r.last_name, r.first_name, r.tax_code, r.birth_date, old.membership_card_number
    from membership_register r where r.id = (select max(r2.id) from membership_register r2 where r2.user_association_id = old.id);

-- The cascade from users to user_associations does not fire the trigger above.
create trigger membership_register_person_deleted before delete on users for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     effective_date, exit_reason, last_name, first_name, tax_code, birth_date, card_number)
    select ua.association_id, ua.id, old.id,
           (select r.register_number from membership_register r where r.user_association_id = ua.id order by r.id limit 1),
           case when ua.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then 'REMOVED' else 'EXIT' end,
           ua.status, coalesce(ua.exit_date, utc_date()),
           case when ua.status in ('RESIGNED', 'EXCLUDED', 'DECEASED') then coalesce(ua.exit_reason, ua.status) else 'REMOVED' end,
           old.last_name, old.first_name, old.tax_code, old.birth_date, ua.membership_card_number
    from user_associations ua where ua.user_id = old.id;

create trigger membership_register_person_data after update on users for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    select ua.association_id, ua.id, new.id,
           (select r.register_number from membership_register r where r.user_association_id = ua.id order by r.id limit 1),
           'PERSON_DATA', ua.status, ua.status, utc_date(),
           new.last_name, new.first_name, new.tax_code, new.birth_date, ua.membership_card_number
    from user_associations ua
    where ua.user_id = new.id
      and (not (old.first_name <=> new.first_name) or not (old.last_name <=> new.last_name)
           or not (old.tax_code <=> new.tax_code) or not (old.birth_date <=> new.birth_date));

create trigger membership_register_no_update before update on membership_register for each row
    signal sqlstate '45000' set message_text = 'membership_register is append-only';
create trigger membership_register_no_delete before delete on membership_register for each row
    signal sqlstate '45000' set message_text = 'membership_register is append-only';
