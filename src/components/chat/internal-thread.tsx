"use client";

import { useEffect, useRef, useState } from "react";
import { User } from "lucide-react";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { InternalMessage, Profile } from "@/lib/supabase/types";
import { UNREAD_REFRESH_EVENT } from "@/hooks/use-unread-counts";

interface InternalThreadViewProps {
  threadId: string;
  currentUser: Profile;
}

interface MessageWithSender extends InternalMessage {
  sender_name?: string;
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function InternalThreadView({
  threadId,
  currentUser,
}: InternalThreadViewProps) {
  const [messages, setMessages] = useState<MessageWithSender[]>([]);
  const [loading, setLoading] = useState(true);
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [memberNames, setMemberNames] = useState<Map<string, string>>(new Map());
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch messages and member info
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function load() {
      setLoading(true);

      const [msgRes, membersRes] = await Promise.all([
        supabase
          .from("internal_messages")
          .select("*")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: true }),
        supabase
          .from("internal_thread_members")
          .select("user_id")
          .eq("thread_id", threadId),
      ]);

      if (cancelled) return;

      const memberIds = (membersRes.data ?? []).map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", memberIds);

      if (cancelled) return;

      const nameMap = new Map<string, string>();
      (profiles ?? []).forEach((p) => nameMap.set(p.id, p.full_name));
      setMemberNames(nameMap);

      const messagesWithNames = (msgRes.data ?? []).map((msg) => ({
        ...msg,
        sender_name: nameMap.get(msg.sender_id) ?? "Unknown",
      }));

      setMessages(messagesWithNames);
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [threadId]);

  // Mark unread messages from others as read when thread is opened
  useEffect(() => {
    const supabase = createClient();

    async function markRead() {
      const { count } = await supabase
        .from("internal_messages")
        .update({ is_read: true }, { count: "exact" })
        .eq("thread_id", threadId)
        .neq("sender_id", currentUser.id)
        .eq("is_read", false);

      if (count && count > 0) {
        window.dispatchEvent(new Event(UNREAD_REFRESH_EVENT));
      }
    }

    markRead();
  }, [threadId, currentUser.id, messages]);

  // Realtime for new messages
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`internal-msgs-${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "internal_messages",
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
          const newMsg = payload.new as InternalMessage;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [
              ...prev,
              {
                ...newMsg,
                sender_name: memberNames.get(newMsg.sender_id) ?? "Unknown",
              },
            ];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [threadId, memberNames]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    }
  }, [value]);

  const handleSend = async () => {
    const trimmed = value.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const supabase = createClient();

    await supabase.from("internal_messages").insert({
      thread_id: threadId,
      sender_id: currentUser.id,
      content: trimmed,
    });

    await supabase
      .from("internal_threads")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", threadId);

    setValue("");
    setSending(false);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Get thread display name (other members)
  const otherNames = [...memberNames.entries()]
    .filter(([id]) => id !== currentUser.id)
    .map(([, name]) => name);
  const threadTitle = otherNames.length > 0 ? otherNames.join(", ") : "Team Chat";

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100">
          <User className="h-4 w-4 text-violet-600" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">{threadTitle}</h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No messages yet. Say hello!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === currentUser.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                    isMine
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
                <p
                  className={`mt-1 text-xs text-slate-400 ${
                    isMine ? "text-right" : "text-left"
                  }`}
                >
                  {msg.sender_name} &middot; {formatTime(msg.created_at)}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 bg-white px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button
            onClick={handleSend}
            disabled={!value.trim() || sending}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
