-- =============================================================================
-- Migration: 00002_add_internal_chat_and_widget.sql
-- Description: Add internal staff-to-staff messaging and embeddable chat widget
-- SAFE: Uses IF NOT EXISTS / DROP IF EXISTS so it can be re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. New tables
-- ---------------------------------------------------------------------------

-- ---- internal_threads ----
CREATE TABLE IF NOT EXISTS public.internal_threads (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ---- internal_thread_members ----
CREATE TABLE IF NOT EXISTS public.internal_thread_members (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.internal_threads(id) ON DELETE CASCADE,
  user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  UNIQUE (thread_id, user_id)
);

-- ---- internal_messages ----
CREATE TABLE IF NOT EXISTS public.internal_messages (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id  uuid        NOT NULL REFERENCES public.internal_threads(id) ON DELETE CASCADE,
  sender_id  uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content    text        NOT NULL,
  is_read    boolean     DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- ---- widget_customers ----
CREATE TABLE IF NOT EXISTS public.widget_customers (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name       text        NOT NULL,
  email      text        NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (company_id, email)
);

-- ---------------------------------------------------------------------------
-- 2. Modify conversations table
-- ---------------------------------------------------------------------------

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'customer'
    CHECK (type IN ('customer', 'internal'));

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS widget_customer_id uuid
    REFERENCES public.widget_customers(id) ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- 3. Modify messages table — update sender_type check constraint
-- ---------------------------------------------------------------------------

ALTER TABLE public.messages
  DROP CONSTRAINT IF EXISTS messages_sender_type_check;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_sender_type_check
    CHECK (sender_type IN ('staff', 'admin', 'customer'));

-- ---------------------------------------------------------------------------
-- 4. Indexes on all FK columns for new tables
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_internal_threads_company_id
  ON public.internal_threads (company_id);

CREATE INDEX IF NOT EXISTS idx_internal_thread_members_thread_id
  ON public.internal_thread_members (thread_id);

CREATE INDEX IF NOT EXISTS idx_internal_thread_members_user_id
  ON public.internal_thread_members (user_id);

CREATE INDEX IF NOT EXISTS idx_internal_messages_thread_id
  ON public.internal_messages (thread_id);

CREATE INDEX IF NOT EXISTS idx_internal_messages_sender_id
  ON public.internal_messages (sender_id);

CREATE INDEX IF NOT EXISTS idx_internal_messages_created_at
  ON public.internal_messages (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_widget_customers_company_id
  ON public.widget_customers (company_id);

CREATE INDEX IF NOT EXISTS idx_conversations_widget_customer_id
  ON public.conversations (widget_customer_id);

-- ---------------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------------

-- ---- internal_threads ----
ALTER TABLE public.internal_threads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "internal_threads_select" ON public.internal_threads;
CREATE POLICY "internal_threads_select" ON public.internal_threads
  FOR SELECT USING (company_id = public.get_my_company_id());

DROP POLICY IF EXISTS "internal_threads_insert" ON public.internal_threads;
CREATE POLICY "internal_threads_insert" ON public.internal_threads
  FOR INSERT WITH CHECK (company_id = public.get_my_company_id());

-- ---- internal_thread_members ----
ALTER TABLE public.internal_thread_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "internal_thread_members_select" ON public.internal_thread_members;
CREATE POLICY "internal_thread_members_select" ON public.internal_thread_members
  FOR SELECT USING (
    thread_id IN (
      SELECT id FROM public.internal_threads
      WHERE company_id = public.get_my_company_id()
    )
  );

DROP POLICY IF EXISTS "internal_thread_members_insert" ON public.internal_thread_members;
CREATE POLICY "internal_thread_members_insert" ON public.internal_thread_members
  FOR INSERT WITH CHECK (
    thread_id IN (
      SELECT id FROM public.internal_threads
      WHERE company_id = public.get_my_company_id()
    )
  );

-- ---- internal_messages ----
ALTER TABLE public.internal_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "internal_messages_select" ON public.internal_messages;
CREATE POLICY "internal_messages_select" ON public.internal_messages
  FOR SELECT USING (
    thread_id IN (
      SELECT thread_id FROM public.internal_thread_members
      WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "internal_messages_insert" ON public.internal_messages;
CREATE POLICY "internal_messages_insert" ON public.internal_messages
  FOR INSERT WITH CHECK (
    thread_id IN (
      SELECT thread_id FROM public.internal_thread_members
      WHERE user_id = auth.uid()
    )
  );

-- ---- widget_customers ----
ALTER TABLE public.widget_customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "widget_customers_select" ON public.widget_customers;
CREATE POLICY "widget_customers_select" ON public.widget_customers
  FOR SELECT USING (company_id = public.get_my_company_id());

DROP POLICY IF EXISTS "widget_customers_insert" ON public.widget_customers;
CREATE POLICY "widget_customers_insert" ON public.widget_customers
  FOR INSERT WITH CHECK (company_id = public.get_my_company_id());

-- ---------------------------------------------------------------------------
-- 6. Supabase Realtime
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'internal_threads'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.internal_threads;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'internal_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.internal_messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'internal_thread_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.internal_thread_members;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'widget_customers'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.widget_customers;
  END IF;
END $$;
