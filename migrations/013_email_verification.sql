alter table accounts add column if not exists email_verified boolean not null default false;

update accounts
set email_verified = true
where email_verified = false;

create table if not exists email_verifications (
  id text primary key,
  account_id text not null references accounts(id),
  code_hash text not null,
  token_hash text not null unique,
  demo_code text,
  demo_token text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_verifications_account_idx
  on email_verifications (account_id, created_at desc);
