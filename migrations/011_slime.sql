alter table profiles add column if not exists slime_balance integer not null default 0;
alter table profiles add column if not exists last_daily_slime_at timestamptz;
alter table profiles add column if not exists boost_until timestamptz;
alter table profiles add column if not exists slime_welcome_granted boolean not null default false;

create table if not exists slime_transactions (
  id text primary key,
  profile_id text not null references profiles(id),
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists slime_transactions_profile_idx
  on slime_transactions (profile_id, created_at desc);

alter table conversations add column if not exists glow boolean not null default false;
