alter table conversations
  add column if not exists status text not null default 'accepted';

alter table conversations
  add column if not exists requested_by text references profiles(id);

update conversations
set status = 'accepted'
where status is null or status = '';

create table if not exists request_seeds (
  owner_key text primary key,
  created_at timestamptz not null default now()
);
