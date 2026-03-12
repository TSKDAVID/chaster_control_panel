-- ============================================================
-- Real Management Features
-- Business Hours, Auto-Assignment, Staff Management
-- ============================================================

-- 1. Business Hours (per company operating schedule)
CREATE TABLE IF NOT EXISTS business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  day_of_week int NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday
  is_open boolean NOT NULL DEFAULT true,
  open_time time NOT NULL DEFAULT '09:00',
  close_time time NOT NULL DEFAULT '17:00',
  UNIQUE (company_id, day_of_week)
);

-- 2. Auto-reply settings
ALTER TABLE companies ADD COLUMN IF NOT EXISTS auto_reply_enabled boolean DEFAULT false;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS auto_reply_message text DEFAULT 'Thanks for reaching out! We''re currently outside business hours. We''ll get back to you as soon as we''re back.';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS timezone text DEFAULT 'UTC';

-- 3. Auto-assignment config
ALTER TABLE companies ADD COLUMN IF NOT EXISTS assignment_mode text DEFAULT 'manual' CHECK (assignment_mode IN ('manual', 'round_robin', 'least_busy'));
ALTER TABLE companies ADD COLUMN IF NOT EXISTS last_assigned_to uuid REFERENCES profiles(id); -- for round-robin tracking

-- 4. Staff suspension tracking (some may already exist from migration 003)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_reason text;

-- ============================================================
-- Seed default business hours for existing companies
-- ============================================================
INSERT INTO business_hours (company_id, day_of_week, is_open, open_time, close_time)
SELECT c.id, d.day,
  CASE WHEN d.day IN (0, 6) THEN false ELSE true END,
  '09:00'::time, '17:00'::time
FROM companies c
CROSS JOIN (VALUES (0),(1),(2),(3),(4),(5),(6)) AS d(day)
ON CONFLICT (company_id, day_of_week) DO NOTHING;

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE business_hours ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company members can view business hours" ON business_hours;
CREATE POLICY "Company members can view business hours"
  ON business_hours FOR SELECT
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can manage business hours" ON business_hours;
CREATE POLICY "Admins can manage business hours"
  ON business_hours FOR ALL
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Auto-assignment function (called from API when new conversation comes in)
CREATE OR REPLACE FUNCTION assign_conversation_round_robin(p_company_id uuid)
RETURNS uuid AS $$
DECLARE
  v_next_staff uuid;
  v_last_assigned uuid;
BEGIN
  SELECT last_assigned_to INTO v_last_assigned FROM companies WHERE id = p_company_id;

  SELECT p.id INTO v_next_staff
  FROM profiles p
  WHERE p.company_id = p_company_id
    AND p.role IN ('admin', 'staff')
    AND (p.is_suspended IS NULL OR p.is_suspended = false)
  ORDER BY
    CASE WHEN p.id > COALESCE(v_last_assigned, '00000000-0000-0000-0000-000000000000') THEN 0 ELSE 1 END,
    p.id
  LIMIT 1;

  IF v_next_staff IS NOT NULL THEN
    UPDATE companies SET last_assigned_to = v_next_staff WHERE id = p_company_id;
  END IF;

  RETURN v_next_staff;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION assign_conversation_least_busy(p_company_id uuid)
RETURNS uuid AS $$
DECLARE
  v_staff uuid;
BEGIN
  SELECT p.id INTO v_staff
  FROM profiles p
  LEFT JOIN (
    SELECT assigned_to, COUNT(*) as open_count
    FROM conversations
    WHERE company_id = p_company_id AND status = 'open'
    GROUP BY assigned_to
  ) c ON c.assigned_to = p.id
  WHERE p.company_id = p_company_id
    AND p.role IN ('admin', 'staff')
    AND (p.is_suspended IS NULL OR p.is_suspended = false)
  ORDER BY COALESCE(c.open_count, 0) ASC
  LIMIT 1;

  RETURN v_staff;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
