"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

interface UnreadCounts {
  chat: number;
  teamChat: number;
}

export const UNREAD_REFRESH_EVENT = "chaster:unread-refresh";

const POLL_INTERVAL = 5000;

export function useUnreadCounts(userId: string, companyId: string) {
  const [counts, setCounts] = useState<UnreadCounts>({ chat: 0, teamChat: 0 });
  const mountedRef = useRef(true);

  const fetchChatUnread = useCallback(async () => {
    if (!mountedRef.current) return;
    const supabase = createClient();

    const { data: convos, error: convErr } = await supabase
      .from("conversations")
      .select("id")
      .eq("company_id", companyId);

    if (convErr) {
      console.error("[Chaster] convos query error:", convErr.message);
      return;
    }

    if (!convos || convos.length === 0) {
      console.log("[Chaster] no conversations found for company", companyId);
      setCounts((prev) => (prev.chat === 0 ? prev : { ...prev, chat: 0 }));
      return;
    }

    const convoIds = convos.map((c) => c.id);

    const { data, error: msgErr } = await supabase
      .from("messages")
      .select("conversation_id, sender_id")
      .eq("is_read", false)
      .neq("sender_id", userId)
      .in("conversation_id", convoIds);

    if (msgErr) {
      console.error("[Chaster] unread messages query error:", msgErr.message);
      return;
    }

    // Also check for customer messages (sender_id is null from widget)
    const { data: widgetData } = await supabase
      .from("messages")
      .select("conversation_id")
      .eq("is_read", false)
      .is("sender_id", null)
      .in("conversation_id", convoIds);

    if (!mountedRef.current) return;

    const unreadConvos = new Set<string>();
    (data ?? []).forEach((m) => unreadConvos.add(m.conversation_id));
    (widgetData ?? []).forEach((m) => unreadConvos.add(m.conversation_id));

    const count = unreadConvos.size;
    console.log("[Chaster] unread chat count:", count);
    setCounts((prev) => (prev.chat === count ? prev : { ...prev, chat: count }));
  }, [companyId, userId]);

  const fetchTeamChatUnread = useCallback(async () => {
    if (!mountedRef.current) return;
    const supabase = createClient();

    const { data: memberships } = await supabase
      .from("internal_thread_members")
      .select("thread_id")
      .eq("user_id", userId);

    if (!memberships || memberships.length === 0) {
      setCounts((prev) => (prev.teamChat === 0 ? prev : { ...prev, teamChat: 0 }));
      return;
    }

    const threadIds = memberships.map((m) => m.thread_id);

    const { data } = await supabase
      .from("internal_messages")
      .select("thread_id")
      .eq("is_read", false)
      .neq("sender_id", userId)
      .in("thread_id", threadIds);

    if (!mountedRef.current) return;

    const count = data
      ? new Set(data.map((m) => m.thread_id)).size
      : 0;
    setCounts((prev) => (prev.teamChat === count ? prev : { ...prev, teamChat: count }));
  }, [userId]);

  const fetchAll = useCallback(() => {
    fetchChatUnread();
    fetchTeamChatUnread();
  }, [fetchChatUnread, fetchTeamChatUnread]);

  useEffect(() => {
    mountedRef.current = true;

    fetchAll();

    const pollTimer = setInterval(fetchAll, POLL_INTERVAL);

    const onRefresh = () => {
      // Small delay to let the DB update propagate
      setTimeout(fetchAll, 300);
    };
    window.addEventListener(UNREAD_REFRESH_EVENT, onRefresh);

    const supabase = createClient();

    const chatChannel = supabase
      .channel("unread-chat")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => fetchChatUnread()
      )
      .subscribe();

    const teamChannel = supabase
      .channel("unread-team")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "internal_messages" },
        () => fetchTeamChatUnread()
      )
      .subscribe();

    return () => {
      mountedRef.current = false;
      clearInterval(pollTimer);
      window.removeEventListener(UNREAD_REFRESH_EVENT, onRefresh);
      supabase.removeChannel(chatChannel);
      supabase.removeChannel(teamChannel);
    };
  }, [fetchAll, fetchChatUnread, fetchTeamChatUnread]);

  return counts;
}
