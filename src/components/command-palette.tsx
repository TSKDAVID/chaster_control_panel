"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  MessageSquare,
  Users,
  Settings,
  BarChart3,
  Hash,
  User,
  Zap,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SearchResult {
  id: string;
  type: "conversation" | "staff" | "page";
  title: string;
  subtitle: string;
  icon: "message" | "user" | "page";
}

const PAGES = [
  { id: "p-chat", title: "Chat", subtitle: "Go to live chat", hash: "#chat", icon: "message" as const },
  { id: "p-team", title: "Team Chat", subtitle: "Internal messaging", hash: "#team-chat", icon: "message" as const },
  { id: "p-overview", title: "Analytics", subtitle: "View dashboard analytics", hash: "#overview", icon: "page" as const },
  { id: "p-staff", title: "Staff", subtitle: "Manage team members", hash: "#staff", icon: "user" as const },
  { id: "p-conversations", title: "Conversations", subtitle: "All conversations list", hash: "#conversations", icon: "message" as const },
  { id: "p-customers", title: "Customers", subtitle: "View customers", hash: "#customers", icon: "user" as const },
  { id: "p-widget", title: "Widget", subtitle: "Embed code & settings", hash: "#widget", icon: "page" as const },
  { id: "p-settings", title: "Settings", subtitle: "Account settings", hash: "#settings", icon: "page" as const },
];

export default function CommandPalette({
  companyId,
}: {
  companyId: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  // Keyboard shortcut: Ctrl+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setResults([]);
      setSelectedIdx(0);
    }
  }, [open]);

  const search = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResults(
          PAGES.map((p) => ({
            id: p.id,
            type: "page" as const,
            title: p.title,
            subtitle: p.subtitle,
            icon: p.icon,
          }))
        );
        return;
      }

      setLoading(true);
      const lower = q.toLowerCase();

      // Filter pages
      const pageResults: SearchResult[] = PAGES.filter(
        (p) =>
          p.title.toLowerCase().includes(lower) ||
          p.subtitle.toLowerCase().includes(lower)
      ).map((p) => ({
        id: p.id,
        type: "page",
        title: p.title,
        subtitle: p.subtitle,
        icon: p.icon,
      }));

      // Search conversations
      const { data: convos } = await supabase
        .from("conversations")
        .select("id, customer_name, customer_email, status")
        .eq("company_id", companyId)
        .or(`customer_name.ilike.%${q}%,customer_email.ilike.%${q}%`)
        .limit(5);

      const convoResults: SearchResult[] = (convos || []).map((c) => ({
        id: c.id,
        type: "conversation",
        title: c.customer_name,
        subtitle: `${c.customer_email} · ${c.status}`,
        icon: "message",
      }));

      // Search staff
      const { data: staff } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("company_id", companyId)
        .or(`full_name.ilike.%${q}%,email.ilike.%${q}%`)
        .limit(5);

      const staffResults: SearchResult[] = (staff || []).map((s) => ({
        id: s.id,
        type: "staff",
        title: s.full_name,
        subtitle: `${s.email} · ${s.role}`,
        icon: "user",
      }));

      setResults([...pageResults, ...convoResults, ...staffResults]);
      setSelectedIdx(0);
      setLoading(false);
    },
    [companyId, supabase]
  );

  useEffect(() => {
    const timer = setTimeout(() => search(query), 200);
    return () => clearTimeout(timer);
  }, [query, search]);

  function handleSelect(result: SearchResult) {
    setOpen(false);
    if (result.type === "page") {
      const page = PAGES.find((p) => p.id === result.id);
      if (page) window.location.hash = page.hash;
    } else if (result.type === "conversation") {
      window.location.hash = "#chat";
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("select-conversation", { detail: result.id })
        );
      }, 100);
    } else if (result.type === "staff") {
      window.location.hash = "#staff";
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((prev) => Math.min(prev + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && results[selectedIdx]) {
      handleSelect(results[selectedIdx]);
    }
  }

  const iconMap = {
    message: MessageSquare,
    user: User,
    page: ArrowRight,
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      {/* Palette */}
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search conversations, staff, pages..."
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-72 overflow-y-auto p-2">
          {loading && (
            <p className="px-3 py-4 text-center text-xs text-slate-400">
              Searching...
            </p>
          )}

          {!loading && results.length === 0 && query && (
            <p className="px-3 py-4 text-center text-xs text-slate-400">
              No results found for &ldquo;{query}&rdquo;
            </p>
          )}

          {!loading &&
            results.map((result, idx) => {
              const Icon = iconMap[result.icon];
              return (
                <button
                  key={result.id}
                  onClick={() => handleSelect(result)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    idx === selectedIdx
                      ? "bg-indigo-50 text-indigo-900"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      idx === selectedIdx
                        ? "bg-indigo-100"
                        : "bg-slate-100"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        idx === selectedIdx
                          ? "text-indigo-600"
                          : "text-slate-500"
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {result.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {result.subtitle}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 capitalize shrink-0">
                    {result.type}
                  </span>
                </button>
              );
            })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-slate-100 px-4 py-2 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-100 px-1 py-0.5 font-medium">↑↓</kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-100 px-1 py-0.5 font-medium">↵</kbd>
            Select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-100 px-1 py-0.5 font-medium">esc</kbd>
            Close
          </span>
          <span className="ml-auto flex items-center gap-1">
            <Zap className="h-3 w-3" /> Quick Actions
          </span>
        </div>
      </div>
    </div>
  );
}
