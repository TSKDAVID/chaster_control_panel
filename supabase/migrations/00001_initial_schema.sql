-- =============================================================================
-- Migration: 00001_initial_schema.sql
-- Description: Initial schema for multi-tenant B2B chat platform
-- DESTRUCTIVE: Drops and recreates all tables. Safe for development only.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Clean slate — drop everything in reverse dependency order
-- ---------------------------------------------------------------------------

drop trigger if exists on_message_inserted on public.messages;
drop function if exists public.handle_new_message();
drop function if exists public.get_my_company_id();

drop table if exists public.typing_indicators cascade;
drop table if exists public.messages           cascade;
drop table if exists public.conversations      cascade;
drop table if exists public.profiles           cascade;
drop table if exists public.companies          cascade;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table public.companies (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  created_at timestamptz default now()
);

create table public.profiles (
  id         uuid        primary key references auth.users(id) on delete cascade,
  company_id uuid        not null references public.companies(id) on delete cascade,
  full_name  text        not null,
  email      text        not null,
  role       text        not null default 'staff' check (role in ('admin', 'staff')),
  avatar_url text,
  created_at timestamptz default now()
);

create table public.conversations (
  id             uuid        primary key default gen_random_uuid(),
  company_id     uuid        not null references public.companies(id) on delete cascade,
  customer_name  text        not null,
  customer_email text        not null,
  status         text        not null default 'open' check (status in ('open', 'closed')),
  assigned_to    uuid        references public.profiles(id) on delete set null,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create table public.messages (
  id              uuid        primary key default gen_random_uuid(),
  conversation_id uuid        not null references public.conversations(id) on delete cascade,
  sender_id       uuid        references public.profiles(id) on delete set null,
  sender_type     text        not null check (sender_type in ('staff', 'customer')),
  content         text        not null,
  is_read         boolean     default false,
  created_at      timestamptz default now()
);

create table public.typing_indicators (
  id              uuid        primary key default gen_random_uuid(),
  conversation_id uuid        not null references public.conversations(id) on delete cascade,
  user_id         uuid        not null references public.profiles(id) on delete cascade,
  is_typing       boolean     default false,
  updated_at      timestamptz default now(),
  unique (conversation_id, user_id)
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------

create index idx_profiles_company_id on public.profiles (company_id);

create index idx_conversations_company_id  on public.conversations (company_id);
create index idx_conversations_assigned_to on public.conversations (assigned_to);
create index idx_conversations_status      on public.conversations (status);
create index idx_conversations_updated_at  on public.conversations (updated_at desc);

create index idx_messages_conversation_id on public.messages (conversation_id);
create index idx_messages_sender_id       on public.messages (sender_id);
create index idx_messages_created_at      on public.messages (created_at desc);
create index idx_messages_is_read         on public.messages (is_read) where is_read = false;

create index idx_typing_indicators_conversation_id on public.typing_indicators (conversation_id);
create index idx_typing_indicators_user_id         on public.typing_indicators (user_id);

-- ---------------------------------------------------------------------------
-- 3. Trigger: auto-update conversations.updated_at on new message
-- ---------------------------------------------------------------------------

create function public.handle_new_message()
returns trigger
language plpgsql
security definer
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

create trigger on_message_inserted
  after insert on public.messages
  for each row
  execute function public.handle_new_message();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------

-- Helper: get the current user's company_id
create function public.get_my_company_id()
returns uuid
language sql
stable
security definer
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

-- Enable RLS on every table
alter table public.companies          enable row level security;
alter table public.profiles           enable row level security;
alter table public.conversations      enable row level security;
alter table public.messages           enable row level security;
alter table public.typing_indicators  enable row level security;

-- ---- companies ----

create policy "companies_select" on public.companies
  for select using (id = public.get_my_company_id());

create policy "companies_insert" on public.companies
  for insert with check (auth.uid() is not null);

-- ---- profiles ----

create policy "profiles_select" on public.profiles
  for select using (company_id = public.get_my_company_id());

create policy "profiles_insert" on public.profiles
  for insert with check (id = auth.uid());

create policy "profiles_update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- ---- conversations ----

create policy "conversations_select" on public.conversations
  for select using (company_id = public.get_my_company_id());

create policy "conversations_insert" on public.conversations
  for insert with check (company_id = public.get_my_company_id());

create policy "conversations_update" on public.conversations
  for update
  using (
    company_id = public.get_my_company_id()
    and (
      assigned_to = auth.uid()
      or exists (
        select 1 from public.profiles
        where profiles.id = auth.uid() and profiles.role = 'admin'
      )
    )
  )
  with check (company_id = public.get_my_company_id());

-- ---- messages ----
-- Use a subquery that joins on the conversation's id to check company ownership

create policy "messages_select" on public.messages
  for select using (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  );

create policy "messages_insert" on public.messages
  for insert with check (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  );

-- ---- typing_indicators ----
-- Same pattern: check that the conversation belongs to the user's company

create policy "typing_select" on public.typing_indicators
  for select using (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  );

create policy "typing_insert" on public.typing_indicators
  for insert with check (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  );

create policy "typing_update" on public.typing_indicators
  for update
  using (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  )
  with check (
    conversation_id in (
      select id from public.conversations
      where company_id = public.get_my_company_id()
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Supabase Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'typing_indicators'
  ) then
    alter publication supabase_realtime add table public.typing_indicators;
  end if;
end $$;
