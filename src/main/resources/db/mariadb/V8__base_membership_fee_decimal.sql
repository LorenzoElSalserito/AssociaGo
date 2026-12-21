-- B-20 / BACKEND_SCHEMA S-12: the base membership fee is money, so it is stored
-- as a decimal like the SQLite column (V13: DECIMAL(10, 2)), not as a float.
alter table associations modify base_membership_fee decimal(10,2) default 0.00;
