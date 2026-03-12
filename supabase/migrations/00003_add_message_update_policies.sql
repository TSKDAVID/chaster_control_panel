-- =============================================================================
-- Migration: 00003_add_message_update_policies.sql
-- Description: Add UPDATE RLS policies for messages and internal_messages
--              so staff/admin can mark messages as read.
-- =============================================================================

-- ---- messages: allow update if conversation belongs to user's company ----
DROP POLICY IF EXISTS "messages_update" ON public.messages;
CREATE POLICY "messages_update" ON public.messages
  FOR UPDATE USING (
    conversation_id IN (
      SELECT id FROM public.conversations
      WHERE company_id = public.get_my_company_id()
    )
  )
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM public.conversations
      WHERE company_id = public.get_my_company_id()
    )
  );

-- ---- internal_messages: allow update if user is a thread member ----
DROP POLICY IF EXISTS "internal_messages_update" ON public.internal_messages;
CREATE POLICY "internal_messages_update" ON public.internal_messages
  FOR UPDATE USING (
    thread_id IN (
      SELECT thread_id FROM public.internal_thread_members
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    thread_id IN (
      SELECT thread_id FROM public.internal_thread_members
      WHERE user_id = auth.uid()
    )
  );
