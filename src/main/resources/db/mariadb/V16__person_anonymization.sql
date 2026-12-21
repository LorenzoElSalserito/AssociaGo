-- B-57: the same change as SQLite V52 (soft anonymization of a person, UTC). Anonymizing a person
-- writes no PERSON_DATA line: the members register keeps the names the law requires.
alter table users add column anonymized_at datetime(6) null;

drop trigger membership_register_person_data;
create trigger membership_register_person_data after update on users for each row
    insert into membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    select ua.association_id, ua.id, new.id,
           (select r.register_number from membership_register r where r.user_association_id = ua.id order by r.id limit 1),
           'PERSON_DATA', ua.status, ua.status, utc_date(),
           new.last_name, new.first_name, new.tax_code, new.birth_date, ua.membership_card_number
    from user_associations ua
    where ua.user_id = new.id
      and new.anonymized_at is null
      and (not (old.first_name <=> new.first_name) or not (old.last_name <=> new.last_name)
           or not (old.tax_code <=> new.tax_code) or not (old.birth_date <=> new.birth_date));
