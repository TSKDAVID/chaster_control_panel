-- ============================================================
-- Chaster "Wow" Features Migration
-- Internal Notes, Conversation Tags, CSAT Ratings, Snooze,
-- Visitor Intelligence, Blocked Visitors, Conversation Export
-- ============================================================

-- 1. Internal Notes (private staff-only notes on conversations)
CREATE TABLE IF NOT EXISTS conversation_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conv_notes_conversation ON conversation_notes(conversation_id, created_at DESC);

-- 2. Conversation Tags
CREATE TABLE IF NOT EXISTS conversation_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6b7280',
  created_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

CREATE TABLE IF NOT EXISTS conversation_tag_assignments (
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES conversation_tags(id) ON DELETE CASCADE,
  assigned_at timestamptz DEFAULT now(),
  PRIMARY KEY (conversation_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_tag_assignments_conv ON conversation_tag_assignments(conversation_id);
CREATE INDEX IF NOT EXISTS idx_tag_assignments_tag ON conversation_tag_assignments(tag_id);

-- 3. CSAT Ratings (customer satisfaction after conversation close)
CREATE TABLE IF NOT EXISTS csat_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL UNIQUE REFERENCES conversations(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_csat_company ON csat_ratings(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_csat_rating ON csat_ratings(company_id, rating);

-- 4. Conversation Snooze
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS snoozed_until timestamptz;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS snoozed_by uuid REFERENCES profiles(id);

-- 5. Visitor Intelligence (enrich widget_customers with metadata)
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS browser text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS os text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS device text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS current_page text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS referrer text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS ip_address text;
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS last_seen_at timestamptz DEFAULT now();
ALTER TABLE widget_customers ADD COLUMN IF NOT EXISTS visit_count integer DEFAULT 1;

-- 6. Blocked Visitors
CREATE TABLE IF NOT EXISTS blocked_visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  email text,
  ip_address text,
  reason text,
  blocked_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blocked_company ON blocked_visitors(company_id);
CREATE INDEX IF NOT EXISTS idx_blocked_email ON blocked_visitors(company_id, email);
CREATE INDEX IF NOT EXISTS idx_blocked_ip ON blocked_visitors(company_id, ip_address);

-- ============================================================
-- RLS Policies
-- ============================================================

-- Conversation Notes: company members can CRUD
ALTER TABLE conversation_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can manage notes on their company conversations" ON conversation_notes;
CREATE POLICY "Staff can manage notes on their company conversations"
  ON conversation_notes FOR ALL
  USING (
    conversation_id IN (
      SELECT c.id FROM conversations c
      JOIN profiles p ON p.company_id = c.company_id
      WHERE p.id = auth.uid()
    )
  )
  WITH CHECK (
    conversation_id IN (
      SELECT c.id FROM conversations c
      JOIN profiles p ON p.company_id = c.company_id
      WHERE p.id = auth.uid()
    )
  );

-- Conversation Tags: company members can manage
ALTER TABLE conversation_tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can manage tags" ON conversation_tags;
CREATE POLICY "Company members can manage tags"
  ON conversation_tags FOR ALL
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  )
  WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Tag Assignments: company members can manage
ALTER TABLE conversation_tag_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can manage tag assignments" ON conversation_tag_assignments;
CREATE POLICY "Company members can manage tag assignments"
  ON conversation_tag_assignments FOR ALL
  USING (
    conversation_id IN (
      SELECT c.id FROM conversations c
      JOIN profiles p ON p.company_id = c.company_id
      WHERE p.id = auth.uid()
    )
  )
  WITH CHECK (
    conversation_id IN (
      SELECT c.id FROM conversations c
      JOIN profiles p ON p.company_id = c.company_id
      WHERE p.id = auth.uid()
    )
  );

-- CSAT Ratings: anyone can insert (for widget), company members can read
ALTER TABLE csat_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert csat ratings" ON csat_ratings;
CREATE POLICY "Anyone can insert csat ratings"
  ON csat_ratings FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Company members can read csat ratings" ON csat_ratings;
CREATE POLICY "Company members can read csat ratings"
  ON csat_ratings FOR SELECT
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Blocked Visitors: admins can manage
ALTER TABLE blocked_visitors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage blocked visitors" ON blocked_visitors;
CREATE POLICY "Admins can manage blocked visitors"
  ON blocked_visitors FOR ALL
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super-admin')
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super-admin')
    )
  );

-- Insert some default tags for existing companies
INSERT INTO conversation_tags (company_id, name, color)
SELECT c.id, t.name, t.color
FROM companies c
CROSS JOIN (VALUES
  ('Bug', '#ef4444'),
  ('Feature Request', '#8b5cf6'),
  ('Billing', '#f59e0b'),
  ('Urgent', '#dc2626'),
  ('VIP', '#eab308'),
  ('Follow-up', '#3b82f6'),
  ('Feedback', '#10b981')
) AS t(name, color)
ON CONFLICT (company_id, name) DO NOTHING;
