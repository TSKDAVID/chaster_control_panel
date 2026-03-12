"use client";

import { useState, useEffect } from "react";
import { MessageSquare, Plus, Search } from "lucide-react";
import type { Conversation, Profile } from "@/lib/supabase/types";
import ConversationList from "./conversation-list";
import ChatThread from "./chat-thread";
import NewConversationDialog from "./new-conversation-dialog";

interface ChatDashboardProps {
  initialConversations: Conversation[];
  currentUser: Profile;
}

export default function ChatDashboard({
  initialConversations,
  currentUser,
}: ChatDashboardProps) {
  const [conversations, setConversations] =
    useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showNewDialog, setShowNewDialog] = useState(false);

  // Listen for cross-tab navigation (e.g. "View" from conversations panel)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.conversationId) {
        setActiveId(detail.conversationId);
      }
    };
    window.addEventListener("select-conversation", handler);
    return () => window.removeEventListener("select-conversation", handler);
  }, []);

  const filtered = conversations.filter(
    (c) =>
      c.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      c.customer_email.toLowerCase().includes(search.toLowerCase())
  );

  const handleConversationCreated = (conversation: Conversation) => {
    setConversations((prev) => [conversation, ...prev]);
    setActiveId(conversation.id);
  };

  const handleConversationsUpdated = (updated: Conversation) => {
    setConversations((prev) => {
      const exists = prev.find((c) => c.id === updated.id);
      if (exists) {
        return prev
          .map((c) => (c.id === updated.id ? updated : c))
          .sort(
            (a, b) =>
              new Date(b.updated_at).getTime() -
              new Date(a.updated_at).getTime()
          );
      }
      return [updated, ...prev];
    });
  };

  return (
    <div className="flex h-full">
      {/* LEFT PANE */}
      <div className="flex w-80 flex-col border-r border-slate-200 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Conversations
          </h2>
          <button
            onClick={() => setShowNewDialog(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto">
          <ConversationList
            conversations={filtered}
            activeId={activeId}
            onSelect={setActiveId}
            companyId={currentUser.company_id}
            userId={currentUser.id}
            onConversationUpdated={handleConversationsUpdated}
          />
        </div>
      </div>

      {/* RIGHT PANE */}
      <div className="flex flex-1 flex-col">
        {activeId ? (
          <ChatThread
            conversationId={activeId}
            currentUser={currentUser}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-slate-400">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <MessageSquare className="h-8 w-8 text-slate-300" />
            </div>
            <div className="text-center">
              <p className="text-lg font-medium text-slate-500">
                No conversation selected
              </p>
              <p className="mt-1 text-sm">
                Choose a conversation from the list or start a new one.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* New Conversation Dialog */}
      {showNewDialog && (
        <NewConversationDialog
          companyId={currentUser.company_id}
          onClose={() => setShowNewDialog(false)}
          onCreated={handleConversationCreated}
        />
      )}
    </div>
  );
}
