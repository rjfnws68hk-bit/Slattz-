create table if not exists accounts (
  id text primary key,
  email text not null,
  password_hash text,
  password_salt text,
  apple_sub text unique,
  auth_provider text not null default 'email',
  created_at timestamptz not null default now()
);

create unique index if not exists accounts_email_lower_idx on accounts (lower(email));

create table if not exists sessions (
  id text primary key,
  account_id text not null references accounts(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_account_idx on sessions (account_id);
create index if not exists sessions_expires_idx on sessions (expires_at);

create table if not exists app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

alter table profiles add column if not exists account_id text;
alter table profiles add column if not exists onboarding_complete boolean not null default false;
alter table profiles add column if not exists photo_chosen boolean not null default false;

update profiles
set onboarding_complete = true,
    photo_chosen = true
where onboarded = true
  and onboarding_complete = false;
