"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { TypingIndicator as TypingIndicatorType } from "@/lib/supabase/types";

interface TypingIndicatorProps {
  conversationId: string;
  currentUserId: string;
}

export default function TypingIndicator({
  conversationId,
  currentUserId,
}: TypingIndicatorProps) {
  const [typingUsers, setTypingUsers] = useState<TypingIndicatorType[]>([]);

  useEffect(() => {
    const supabase = createClient();

    // Fetch current typing indicators
    async function fetchTyping() {
      const { data } = await supabase
        .from("typing_indicators")
        .select("*")
        .eq("conversation_id", conversationId)
        .eq("is_typing", true)
        .neq("user_id", currentUserId);
      setTypingUsers(data ?? []);
    }

    fetchTyping();

    const channel = supabase
      .channel(`typing-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "typing_indicators",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const record = payload.new as TypingIndicatorType;
          if (record.user_id === currentUserId) return;

          setTypingUsers((prev) => {
            const filtered = prev.filter((t) => t.user_id !== record.user_id);
            if (record.is_typing) {
              return [...filtered, record];
            }
            return filtered;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, currentUserId]);

  if (typingUsers.length === 0) return null;

  return (
    <div className="flex items-center gap-2 text-xs text-slate-400">
      <span className="inline-flex gap-0.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
      </span>
      <span>
        {typingUsers.length === 1
          ? "Someone is typing..."
          : `${typingUsers.length} people are typing...`}
      </span>
    </div>
  );
}
