"use client";

import { useEffect, useState } from "react";
import { Pin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Conversation } from "@/lib/supabase/types";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  companyId: string;
  userId: string;
  onConversationUpdated: (conversation: Conversation) => void;
}

function formatRelativeTime(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ConversationList({
  conversations,
  activeId,
  onSelect,
  companyId,
  userId,
  onConversationUpdated,
}: ConversationListProps) {
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const supabase = createClient();

  // Load pinned conversations
  useEffect(() => {
    async function loadPins() {
      const { data } = await supabase
        .from("pinned_conversations")
        .select("conversation_id")
        .eq("user_id", userId);
      if (data) {
        setPinnedIds(new Set(data.map((d) => d.conversation_id)));
      }
    }
    loadPins();
  }, [userId]);

  useEffect(() => {
    const channel = supabase
      .channel("conversations-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
          filter: `company_id=eq.${companyId}`,
        },
        (payload) => {
          if (payload.new) {
            onConversationUpdated(payload.new as Conversation);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, onConversationUpdated]);

  async function togglePin(e: React.MouseEvent, conversationId: string) {
    e.stopPropagation();
    const isPinned = pinnedIds.has(conversationId);

    if (isPinned) {
      await supabase
        .from("pinned_conversations")
        .delete()
        .eq("user_id", userId)
        .eq("conversation_id", conversationId);
      setPinnedIds((prev) => {
        const next = new Set(prev);
        next.delete(conversationId);
        return next;
      });
    } else {
      await supabase
        .from("pinned_conversations")
        .insert({ user_id: userId, conversation_id: conversationId });
      setPinnedIds((prev) => new Set(prev).add(conversationId));
    }
  }

  if (conversations.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-slate-400">
        No conversations found.
      </div>
    );
  }

  // Sort: pinned first, then by updated_at
  const sorted = [...conversations].sort((a, b) => {
    const aPinned = pinnedIds.has(a.id);
    const bPinned = pinnedIds.has(b.id);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  const hasPinned = sorted.some((c) => pinnedIds.has(c.id));

  return (
    <ul>
      {hasPinned && (
        <li className="flex items-center gap-1.5 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600 bg-amber-50/50 border-b border-amber-100">
          <Pin className="h-3 w-3" />
          Pinned
        </li>
      )}
      {sorted.map((conversation, idx) => {
        const isActive = conversation.id === activeId;
        const isPinned = pinnedIds.has(conversation.id);
        const isFirstUnpinned =
          hasPinned && !isPinned && (idx === 0 || pinnedIds.has(sorted[idx - 1].id));

        return (
          <li key={conversation.id}>
            {isFirstUnpinned && (
              <div className="border-b border-slate-200 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                Recent
              </div>
            )}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelect(conversation.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(conversation.id); } }}
              className={`group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                isActive
                  ? "bg-indigo-50 border-r-2 border-indigo-600"
                  : "hover:bg-slate-50"
              } ${isPinned && !isActive ? "bg-amber-50/30" : ""}`}
            >
              {/* Avatar */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold uppercase text-slate-600">
                {conversation.customer_name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p
                    className={`truncate text-sm font-medium ${
                      isActive ? "text-indigo-900" : "text-slate-900"
                    }`}
                  >
                    {conversation.customer_name}
                  </p>
                  <div className="flex items-center gap-1 ml-2 shrink-0">
                    <button
                      onClick={(e) => togglePin(e, conversation.id)}
                      className={`p-0.5 rounded transition-colors ${
                        isPinned
                          ? "text-amber-500"
                          : "text-transparent group-hover:text-slate-300 hover:!text-slate-500"
                      }`}
                      title={isPinned ? "Unpin" : "Pin conversation"}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <span className="text-xs text-slate-400">
                      {formatRelativeTime(conversation.updated_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="truncate text-xs text-slate-500">
                    {conversation.customer_email}
                  </p>
                  <div className="flex items-center gap-1.5 ml-2 shrink-0">
                    {conversation.priority === "urgent" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" title="Urgent" />
                    )}
                    {conversation.priority === "high" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title="High" />
                    )}
                    {conversation.snoozed_until &&
                      new Date(conversation.snoozed_until) > new Date() && (
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-400" title="Snoozed" />
                      )}
                    {conversation.status === "open" && (
                      <span className="h-2 w-2 rounded-full bg-indigo-500" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
