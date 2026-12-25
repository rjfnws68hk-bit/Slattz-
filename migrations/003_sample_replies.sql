create table if not exists sample_replies (
  replied_to_message_id text primary key,
  conversation_id text not null references conversations(id),
  created_at timestamptz not null default now()
);
