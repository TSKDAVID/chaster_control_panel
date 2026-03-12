-- ============================================================
-- Dashboard Enhancement Features
-- Staff Presence, Pinned Conversations, Activity Feed
-- ============================================================

-- 1. Staff Presence (track who's online)
CREATE TABLE IF NOT EXISTS staff_presence (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'away', 'offline')),
  last_heartbeat timestamptz DEFAULT now(),
  current_page text
);

-- 2. Pinned Conversations (per-user pins)
CREATE TABLE IF NOT EXISTS pinned_conversations (
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  pinned_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, conversation_id)
);

CREATE INDEX IF NOT EXISTS idx_pinned_user ON pinned_conversations(user_id);

-- 3. Activity Feed (company-level event log)
CREATE TABLE IF NOT EXISTS activity_feed (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES profiles(id),
  actor_name text NOT NULL,
  event_type text NOT NULL,
  description text NOT NULL,
  entity_type text,
  entity_id text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_company ON activity_feed(company_id, created_at DESC);

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE staff_presence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can view presence" ON staff_presence;
CREATE POLICY "Company members can view presence"
  ON staff_presence FOR SELECT
  USING (
    user_id IN (
      SELECT p2.id FROM profiles p2
      WHERE p2.company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can update own presence" ON staff_presence;
CREATE POLICY "Users can update own presence"
  ON staff_presence FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER TABLE pinned_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own pins" ON pinned_conversations;
CREATE POLICY "Users can manage own pins"
  ON pinned_conversations FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can view activity" ON activity_feed;
CREATE POLICY "Company members can view activity"
  ON activity_feed FOR SELECT
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

DROP POLICY IF EXISTS "Company members can insert activity" ON activity_feed;
CREATE POLICY "Company members can insert activity"
  ON activity_feed FOR INSERT
  WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );
