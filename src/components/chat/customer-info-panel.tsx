"use client";

import { useEffect, useState } from "react";
import { User, Mail, Clock, MessageSquare, X, Globe, Monitor, MapPin, ExternalLink, Eye } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface VisitorMeta {
  browser: string | null;
  os: string | null;
  device: string | null;
  country: string | null;
  city: string | null;
  current_page: string | null;
  referrer: string | null;
  ip_address: string | null;
  last_seen_at: string | null;
  visit_count: number;
}

interface CustomerInfo {
  name: string;
  email: string;
  firstSeen: string;
  totalConversations: number;
  totalMessages: number;
  visitor: VisitorMeta | null;
}

interface CustomerInfoPanelProps {
  conversationId: string;
  companyId: string;
  onClose: () => void;
}

export default function CustomerInfoPanel({
  conversationId,
  companyId,
  onClose,
}: CustomerInfoPanelProps) {
  const [info, setInfo] = useState<CustomerInfo | null>(null);
  const [pastConversations, setPastConversations] = useState<
    { id: string; status: string; updated_at: string; message_count: number }[]
  >([]);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      // Get current conversation
      const { data: conv } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", conversationId)
        .single();

      if (!conv) return;

      // Find all conversations from this customer email
      const { data: allConvs } = await supabase
        .from("conversations")
        .select("*")
        .eq("company_id", companyId)
        .eq("customer_email", conv.customer_email)
        .order("updated_at", { ascending: false });

      const convs = allConvs ?? [];

      // Count total messages across all conversations
      let totalMsgs = 0;
      const convsWithCounts = await Promise.all(
        convs.map(async (c) => {
          const { count } = await supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .eq("conversation_id", c.id);
          const msgCount = count ?? 0;
          totalMsgs += msgCount;
          return { ...c, message_count: msgCount };
        })
      );

      // Fetch visitor intelligence from widget_customers
      let visitorMeta: VisitorMeta | null = null;
      if (conv.widget_customer_id) {
        const { data: wc } = await supabase
          .from("widget_customers")
          .select("browser, os, device, country, city, current_page, referrer, ip_address, last_seen_at, visit_count")
          .eq("id", conv.widget_customer_id)
          .single();
        if (wc) visitorMeta = wc as VisitorMeta;
      }

      setInfo({
        name: conv.customer_name,
        email: conv.customer_email,
        firstSeen: convs.length > 0 ? convs[convs.length - 1].created_at : conv.created_at,
        totalConversations: convs.length,
        totalMessages: totalMsgs,
        visitor: visitorMeta,
      });

      setPastConversations(
        convsWithCounts
          .filter((c) => c.id !== conversationId)
          .slice(0, 5)
          .map((c) => ({
            id: c.id,
            status: c.status,
            updated_at: c.updated_at,
            message_count: c.message_count,
          }))
      );
    }
    load();
  }, [conversationId, companyId]);

  if (!info) {
    return (
      <div className="flex h-full w-72 items-center justify-center border-l border-slate-200 bg-white">
        <p className="text-sm text-slate-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-72 flex-col border-l border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900">Customer Info</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Avatar + Name */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-lg font-bold text-indigo-600">
            {info.name.charAt(0).toUpperCase()}
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {info.name}
          </p>
          <p className="text-xs text-slate-500">{info.email}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-slate-50 p-3 text-center">
            <MessageSquare className="mx-auto h-4 w-4 text-slate-400" />
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {info.totalConversations}
            </p>
            <p className="text-[10px] text-slate-500">Conversations</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 text-center">
            <Mail className="mx-auto h-4 w-4 text-slate-400" />
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {info.totalMessages}
            </p>
            <p className="text-[10px] text-slate-500">Messages</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          First seen{" "}
          {new Date(info.firstSeen).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </div>

        {/* Visitor Intelligence */}
        {info.visitor && (
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Visitor Details
            </h4>
            <div className="space-y-2">
              {(info.visitor.browser || info.visitor.os) && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Monitor className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{[info.visitor.browser, info.visitor.os].filter(Boolean).join(" · ")}</span>
                </div>
              )}
              {info.visitor.device && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Monitor className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{info.visitor.device}</span>
                </div>
              )}
              {(info.visitor.city || info.visitor.country) && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{[info.visitor.city, info.visitor.country].filter(Boolean).join(", ")}</span>
                </div>
              )}
              {info.visitor.ip_address && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono text-[11px]">{info.visitor.ip_address}</span>
                </div>
              )}
              {info.visitor.current_page && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{info.visitor.current_page}</span>
                </div>
              )}
              {info.visitor.referrer && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">From: {info.visitor.referrer}</span>
                </div>
              )}
              <div className="flex items-center gap-3 text-[10px] text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {info.visitor.visit_count} visit{info.visitor.visit_count !== 1 ? "s" : ""}
                </span>
                {info.visitor.last_seen_at && (
                  <span>
                    Last seen {new Date(info.visitor.last_seen_at).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Past conversations */}
        {pastConversations.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Past Conversations
            </h4>
            <div className="space-y-2">
              {pastConversations.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        c.status === "open"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {c.status}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {c.message_count} msgs
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {new Date(c.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
