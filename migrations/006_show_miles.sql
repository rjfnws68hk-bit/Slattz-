alter table profiles
  add column if not exists show_miles_on_cards boolean not null default false;
