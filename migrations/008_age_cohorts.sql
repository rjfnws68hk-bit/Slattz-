alter table profiles drop constraint if exists profiles_age_check;
alter table profiles add constraint profiles_age_check check (age >= 13 and age <= 99);

alter table profiles drop constraint if exists profiles_pref_min_age_check;
alter table profiles add constraint profiles_pref_min_age_check check (pref_min_age >= 13);

alter table profiles drop constraint if exists profiles_pref_max_age_check;
alter table profiles add constraint profiles_pref_max_age_check check (pref_max_age >= 13);
