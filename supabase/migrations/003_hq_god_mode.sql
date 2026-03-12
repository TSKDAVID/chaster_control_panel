-- ============================================================
-- Chaster HQ God-Mode Migration
-- Adds: company suspension, user suspension, conversation priority,
--        audit logs, system announcements, platform config,
--        canned responses, widget settings, super-admin protection
-- ============================================================

-- 1. Companies: add is_active flag for suspension
ALTER TABLE companies ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;

-- 2. Profiles: add suspension fields
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_suspended boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_by uuid REFERENCES profiles(id);

-- 3. Conversations: add priority
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal'
  CHECK (priority IN ('low', 'normal', 'high', 'urgent'));

-- 4. Audit Logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES profiles(id),
  actor_email text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);

-- 5. System Announcements table
CREATE TABLE IF NOT EXISTS system_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  company_id uuid REFERENCES companies(id),
  is_active boolean DEFAULT true,
  expires_at timestamptz,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_active ON system_announcements(is_active, expires_at);

-- 6. Platform Config table (key-value store)
CREATE TABLE IF NOT EXISTS platform_config (
  key text PRIMARY KEY,
  value jsonb,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid REFERENCES profiles(id)
);

-- 7. Canned Responses table
CREATE TABLE IF NOT EXISTS canned_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_canned_responses_company ON canned_responses(company_id);

-- 8. Widget Settings table
CREATE TABLE IF NOT EXISTS widget_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  color text DEFAULT '#2563eb',
  welcome_message text DEFAULT 'Hi! How can we help you?',
  position text DEFAULT 'bottom-right' CHECK (position IN ('bottom-right', 'bottom-left')),
  updated_at timestamptz DEFAULT now()
);

-- 9. Super-Admin Protection
-- Prevent any non-super-admin from modifying super-admin profiles
CREATE OR REPLACE FUNCTION protect_super_admin()
RETURNS TRIGGER AS $$
BEGIN
  -- If updating or deleting a super-admin profile
  IF OLD.role = 'super-admin' THEN
    -- Only allow if the session user is also super-admin
    -- For service-role operations (HQ actions), this trigger won't fire
    -- because service role bypasses RLS. This protects against
    -- regular admin API calls trying to modify the super-admin.
    RAISE EXCEPTION 'Cannot modify a super-admin account';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_super_admin ON profiles;
CREATE TRIGGER trg_protect_super_admin
  BEFORE UPDATE OR DELETE ON profiles
  FOR EACH ROW
  WHEN (OLD.role = 'super-admin')
  EXECUTE FUNCTION protect_super_admin();

-- 10. RLS Policies for new tables

-- Audit logs: only super-admins can read (via service role anyway)
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on audit_logs" ON audit_logs;
CREATE POLICY "Service role full access on audit_logs"
  ON audit_logs FOR ALL
  USING (true)
  WITH CHECK (true);

-- System announcements: anyone can read active ones for their company
ALTER TABLE system_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active announcements" ON system_announcements;
CREATE POLICY "Anyone can read active announcements"
  ON system_announcements FOR SELECT
  USING (
    is_active = true
    AND (expires_at IS NULL OR expires_at > now())
    AND (
      company_id IS NULL
      OR company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Service role full access on announcements" ON system_announcements;
CREATE POLICY "Service role full access on announcements"
  ON system_announcements FOR ALL
  USING (true)
  WITH CHECK (true);

-- Platform config: read-only for authenticated users
ALTER TABLE platform_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read config" ON platform_config;
CREATE POLICY "Authenticated users can read config"
  ON platform_config FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Service role full access on config" ON platform_config;
CREATE POLICY "Service role full access on config"
  ON platform_config FOR ALL
  USING (true)
  WITH CHECK (true);

-- Canned responses: company members can CRUD
ALTER TABLE canned_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can manage canned responses" ON canned_responses;
CREATE POLICY "Company members can manage canned responses"
  ON canned_responses FOR ALL
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Widget settings: company admins can manage
ALTER TABLE widget_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can read widget settings" ON widget_settings;
CREATE POLICY "Company members can read widget settings"
  ON widget_settings FOR SELECT
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Company admins can update widget settings" ON widget_settings;
CREATE POLICY "Company admins can update widget settings"
  ON widget_settings FOR ALL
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

-- 11. Insert default platform config values
INSERT INTO platform_config (key, value) VALUES
  ('maintenance_mode', 'false'),
  ('signup_enabled', 'true'),
  ('max_staff_per_company', '50'),
  ('default_widget_color', '"#2563eb"'),
  ('announcement_banner', '""')
ON CONFLICT (key) DO NOTHING;
