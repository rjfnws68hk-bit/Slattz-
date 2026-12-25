alter table profiles add column if not exists lat double precision;
alter table profiles add column if not exists lng double precision;
alter table profiles add column if not exists share_location boolean not null default false;

update profiles
set share_location = true
where is_sample = true
  and share_location = false;
