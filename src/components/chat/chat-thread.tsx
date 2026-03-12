"use client";

import { useEffect, useRef, useState } from "react";
import { X, RotateCcw, User, PanelRightOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Message, Profile } from "@/lib/supabase/types";
import { UNREAD_REFRESH_EVENT } from "@/hooks/use-unread-counts";
import MessageInput from "./message-input";
import TypingIndicator from "./typing-indicator";
import AssignDropdown from "./assign-dropdown";
import PriorityBadge from "./priority-badge";
import CustomerInfoPanel from "./customer-info-panel";
import InternalNotes from "./internal-notes";
import ConversationTags from "./conversation-tags";
import SnoozeMenu from "./snooze-menu";
import CsatDisplay from "./csat-display";
import ExportConversation from "./export-conversation";

interface ChatThreadProps {
  conversationId: string;
  currentUser: Profile;
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatThread({
  conversationId,
  currentUser,
}: ChatThreadProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<"open" | "closed">("open");
  const [customerName, setCustomerName] = useState("");
  const [assignedTo, setAssignedTo] = useState<string | null>(null);
  const [priority, setPriority] = useState<"low" | "normal" | "high" | "urgent">("normal");
  const [snoozedUntil, setSnoozedUntil] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCustomerInfo, setShowCustomerInfo] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Fetch initial data
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function load() {
      setLoading(true);

      const [convRes, msgRes] = await Promise.all([
        supabase
          .from("conversations")
          .select("*")
          .eq("id", conversationId)
          .single(),
        supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true }),
      ]);

      if (cancelled) return;

      if (convRes.data) {
        setStatus(convRes.data.status);
        setCustomerName(convRes.data.customer_name);
        setAssignedTo(convRes.data.assigned_to);
        setPriority(convRes.data.priority || "normal");
        setSnoozedUntil(convRes.data.snoozed_until || null);
      }

      setMessages(msgRes.data ?? []);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  // Mark unread customer messages as read when conversation is opened
  useEffect(() => {
    const supabase = createClient();

    async function markRead() {
      // Mark messages not sent by current user as read
      const { error, count } = await supabase
        .from("messages")
        .update({ is_read: true }, { count: "exact" })
        .eq("conversation_id", conversationId)
        .eq("is_read", false)
        .neq("sender_id", currentUser.id);

      // Also mark widget messages (sender_id is null)
      const { count: widgetCount } = await supabase
        .from("messages")
        .update({ is_read: true }, { count: "exact" })
        .eq("conversation_id", conversationId)
        .eq("is_read", false)
        .is("sender_id", null);

      if (error) {
        console.error("[Chaster] mark-read error:", error.message, error.code);
      }

      const totalMarked = (count ?? 0) + (widgetCount ?? 0);
      if (totalMarked > 0) {
        window.dispatchEvent(new Event(UNREAD_REFRESH_EVENT));
      }
    }

    if (conversationId) markRead();
  }, [conversationId, currentUser.id, messages]);

  // Subscribe to new messages
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const toggleStatus = async () => {
    const supabase = createClient();
    const newStatus = status === "open" ? "closed" : "open";
    await supabase
      .from("conversations")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", conversationId);
    setStatus(newStatus);
  };

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200">
            <User className="h-4 w-4 text-slate-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {customerName}
            </h3>
            <span
              className={`inline-block text-xs font-medium ${
                status === "open" ? "text-emerald-600" : "text-slate-400"
              }`}
            >
              {status === "open" ? "Open" : "Closed"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PriorityBadge
            conversationId={conversationId}
            initialPriority={priority}
          />
          <AssignDropdown
            conversationId={conversationId}
            companyId={currentUser.company_id}
            currentAssignedTo={assignedTo}
          />
          <SnoozeMenu
            conversationId={conversationId}
            currentUserId={currentUser.id}
            snoozedUntil={snoozedUntil}
            onSnoozeChange={setSnoozedUntil}
          />
          <ExportConversation
            conversationId={conversationId}
            customerName={customerName}
          />
          <button
            onClick={() => setShowCustomerInfo(!showCustomerInfo)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={toggleStatus}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              status === "open"
                ? "text-rose-600 hover:bg-rose-50"
                : "text-emerald-600 hover:bg-emerald-50"
            }`}
          >
            {status === "open" ? (
              <>
                <X className="h-4 w-4" />
                Close
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" />
                Reopen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tags Bar */}
      <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-2">
        <ConversationTags
          conversationId={conversationId}
          companyId={currentUser.company_id}
        />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No messages yet. Start the conversation below.
          </div>
        ) : (
          messages.map((msg) => {
            const isInternal =
              msg.sender_type === "staff" || msg.sender_type === "admin";
            const senderLabel =
              msg.sender_type === "admin"
                ? "Admin"
                : msg.sender_type === "staff"
                ? "Staff"
                : customerName;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isInternal ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                    isInternal
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
                <p
                  className={`mt-1 text-xs text-slate-400 ${
                    isInternal ? "text-right" : "text-left"
                  }`}
                >
                  {senderLabel} &middot; {formatTime(msg.created_at)}
                </p>
              </div>
            );
          })
        )}

        <TypingIndicator
          conversationId={conversationId}
          currentUserId={currentUser.id}
        />
        <div ref={bottomRef} />
      </div>

      {/* CSAT Rating Display */}
      {status === "closed" && (
        <div className="px-6 py-2 border-t border-slate-100">
          <CsatDisplay conversationId={conversationId} />
        </div>
      )}

      {/* Internal Notes */}
      <InternalNotes
        conversationId={conversationId}
        currentUserId={currentUser.id}
      />

      {/* Input */}
      <MessageInput
        conversationId={conversationId}
        senderId={currentUser.id}
        senderRole={currentUser.role as "admin" | "staff"}
        companyId={currentUser.company_id}
      />
      </div>

      {/* Customer info panel */}
      {showCustomerInfo && (
        <CustomerInfoPanel
          conversationId={conversationId}
          companyId={currentUser.company_id}
          onClose={() => setShowCustomerInfo(false)}
        />
      )}
    </div>
  );
}
