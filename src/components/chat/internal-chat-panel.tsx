"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Plus, Search, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, InternalThread } from "@/lib/supabase/types";
import InternalThreadView from "./internal-thread";
import NewDmDialog from "./new-dm-dialog";

interface InternalChatPanelProps {
  currentUser: Profile;
}

interface ThreadWithDetails extends InternalThread {
  members: { user_id: string; profile?: { full_name: string; email: string } }[];
  last_message?: { content: string; created_at: string };
}

export default function InternalChatPanel({ currentUser }: InternalChatPanelProps) {
  const [threads, setThreads] = useState<ThreadWithDetails[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showNewDm, setShowNewDm] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadThreads = useCallback(async () => {
    const supabase = createClient();

    const { data: memberRows } = await supabase
      .from("internal_thread_members")
      .select("thread_id")
      .eq("user_id", currentUser.id);

    if (!memberRows || memberRows.length === 0) {
      setThreads([]);
      setLoading(false);
      return;
    }

    const threadIds = memberRows.map((m) => m.thread_id);

    const { data: threadRows } = await supabase
      .from("internal_threads")
      .select("*")
      .in("id", threadIds)
      .order("updated_at", { ascending: false });

    if (!threadRows) {
      setLoading(false);
      return;
    }

    const { data: allMembers } = await supabase
      .from("internal_thread_members")
      .select("thread_id, user_id")
      .in("thread_id", threadIds);

    const memberUserIds = [...new Set((allMembers ?? []).map((m) => m.user_id))];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", memberUserIds);

    const profileMap = new Map(
      (profiles ?? []).map((p) => [p.id, { full_name: p.full_name, email: p.email }])
    );

    const threadsWithDetails: ThreadWithDetails[] = [];
    for (const thread of threadRows) {
      const membersForThread = (allMembers ?? [])
        .filter((m) => m.thread_id === thread.id)
        .map((m) => ({
          user_id: m.user_id,
          profile: profileMap.get(m.user_id),
        }));

      const { data: lastMsg } = await supabase
        .from("internal_messages")
        .select("content, created_at")
        .eq("thread_id", thread.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      threadsWithDetails.push({
        ...thread,
        members: membersForThread,
        last_message: lastMsg ?? undefined,
      });
    }

    setThreads(threadsWithDetails);
    setLoading(false);
  }, [currentUser.id]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Realtime subscription for new messages to update thread list
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("internal-messages-global")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "internal_messages",
        },
        (payload) => {
          const msg = payload.new as { thread_id: string; content: string; created_at: string };
          setThreads((prev) => {
            const idx = prev.findIndex((t) => t.id === msg.thread_id);
            if (idx === -1) return prev;
            const updated = [...prev];
            updated[idx] = {
              ...updated[idx],
              last_message: { content: msg.content, created_at: msg.created_at },
              updated_at: msg.created_at,
            };
            return updated.sort(
              (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
            );
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  function getThreadDisplayName(thread: ThreadWithDetails) {
    const otherMembers = thread.members.filter((m) => m.user_id !== currentUser.id);
    if (otherMembers.length === 0) return "Just you";
    return otherMembers.map((m) => m.profile?.full_name ?? "Unknown").join(", ");
  }

  const filtered = threads.filter((t) => {
    const name = getThreadDisplayName(t).toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const handleThreadCreated = (threadId: string) => {
    setActiveThreadId(threadId);
    setShowNewDm(false);
    loadThreads();
  };

  return (
    <div className="flex h-full">
      {/* LEFT: Thread list */}
      <div className="flex w-80 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-slate-900">Team Chat</h2>
          <button
            onClick={() => setShowNewDm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New
          </button>
        </div>

        <div className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search team chats..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-sm text-slate-400">
              Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-sm text-slate-400">
              <Users className="h-8 w-8 text-slate-300" />
              <p>No team conversations yet</p>
            </div>
          ) : (
            filtered.map((thread) => (
              <button
                key={thread.id}
                onClick={() => setActiveThreadId(thread.id)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                  activeThreadId === thread.id
                    ? "bg-indigo-50 border-r-2 border-indigo-600"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
                  {getThreadDisplayName(thread).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {getThreadDisplayName(thread)}
                  </p>
                  {thread.last_message && (
                    <p className="truncate text-xs text-slate-500">
                      {thread.last_message.content}
                    </p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* RIGHT: Thread view */}
      <div className="flex flex-1 flex-col">
        {activeThreadId ? (
          <InternalThreadView
            threadId={activeThreadId}
            currentUser={currentUser}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-slate-400">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <MessageSquare className="h-8 w-8 text-slate-300" />
            </div>
            <div className="text-center">
              <p className="text-lg font-medium text-slate-500">No chat selected</p>
              <p className="mt-1 text-sm">Pick a conversation or start a new one.</p>
            </div>
          </div>
        )}
      </div>

      {showNewDm && (
        <NewDmDialog
          currentUser={currentUser}
          onClose={() => setShowNewDm(false)}
          onCreated={handleThreadCreated}
        />
      )}
    </div>
  );
}
