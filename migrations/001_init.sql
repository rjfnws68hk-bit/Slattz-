create table if not exists profiles (
  id text primary key,
  owner_key text unique,
  is_sample boolean not null default false,
  display_name text not null default '',
  age integer not null default 18 check (age >= 18 and age <= 99),
  bio text not null default '',
  city text not null default '',
  vibe text not null default '',
  distance_miles integer,
  interests text[] not null default '{}',
  prompts jsonb not null default '[]'::jsonb,
  photo text not null default '',
  pref_min_age integer not null default 21 check (pref_min_age >= 18),
  pref_max_age integer not null default 30 check (pref_max_age >= 18),
  pref_max_distance integer not null default 25 check (pref_max_distance >= 1),
  pref_interests text[] not null default '{}',
  age_confirmed boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists swipes (
  id text primary key,
  actor_id text not null references profiles(id),
  target_id text not null references profiles(id),
  action text not null check (action in ('like', 'pass', 'superlike')),
  created_at timestamptz not null default now(),
  unique (actor_id, target_id)
);

create table if not exists conversations (
  id text primary key,
  profile_a text not null references profiles(id),
  profile_b text not null references profiles(id),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (profile_a, profile_b)
);

create table if not exists conversation_reads (
  conversation_id text not null references conversations(id),
  profile_id text not null references profiles(id),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create table if not exists messages (
  id text primary key,
  conversation_id text not null references conversations(id),
  sender_id text not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists blocks (
  blocker_id text not null references profiles(id),
  blocked_id text not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists mutes (
  muter_id text not null references profiles(id),
  muted_id text not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id)
);

create table if not exists reports (
  id text primary key,
  reporter_id text not null references profiles(id),
  reported_id text not null references profiles(id),
  reason text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists social_seeds (
  owner_key text primary key,
  created_at timestamptz not null default now()
);

create index if not exists swipes_actor_idx on swipes (actor_id, created_at desc);
create index if not exists messages_conversation_idx on messages (conversation_id, created_at);
create index if not exists conversations_a_idx on conversations (profile_a);
create index if not exists conversations_b_idx on conversations (profile_b);
