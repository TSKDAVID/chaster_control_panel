"use client";

import { useEffect, useState, useRef } from "react";
import { Zap, Plus, X, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CannedResponse } from "@/lib/supabase/types";

interface CannedResponsesProps {
  companyId: string;
  onSelect: (content: string) => void;
}

export default function CannedResponses({
  companyId,
  onSelect,
}: CannedResponsesProps) {
  const [open, setOpen] = useState(false);
  const [responses, setResponses] = useState<CannedResponse[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [shortcut, setShortcut] = useState("");
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("canned_responses")
        .select("*")
        .eq("company_id", companyId)
        .order("title");
      if (data) setResponses(data);
    }
    if (open) load();
  }, [companyId, open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setShowCreate(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleCreate() {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data } = await supabase
      .from("canned_responses")
      .insert({
        company_id: companyId,
        title: title.trim(),
        content: content.trim(),
        shortcut: shortcut.trim() || null,
        created_by: user?.id ?? null,
      })
      .select()
      .single();
    if (data) setResponses((prev) => [...prev, data]);
    setTitle("");
    setContent("");
    setShortcut("");
    setShowCreate(false);
    setSaving(false);
  }

  async function handleDelete(id: string) {
    const supabase = createClient();
    await supabase.from("canned_responses").delete().eq("id", id);
    setResponses((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        title="Quick responses"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
      >
        <Zap className="h-4 w-4" />
      </button>

      {open && (
        <div className="absolute bottom-12 left-0 z-30 w-80 rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Quick Responses
            </h3>
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              {showCreate ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </button>
          </div>

          {showCreate && (
            <div className="border-b border-slate-100 px-4 py-3 space-y-2">
              <input
                type="text"
                placeholder="Title (e.g., Greeting)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <textarea
                placeholder="Response content..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={2}
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Shortcut (e.g., /greet)"
                  value={shortcut}
                  onChange={(e) => setShortcut(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  onClick={handleCreate}
                  disabled={saving || !title.trim() || !content.trim()}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto">
            {responses.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-400">
                No quick responses yet. Click + to create one.
              </p>
            ) : (
              responses.map((r) => (
                <div
                  key={r.id}
                  className="group flex items-start gap-2 border-b border-slate-50 px-4 py-2.5 hover:bg-slate-50"
                >
                  <button
                    onClick={() => {
                      onSelect(r.content);
                      setOpen(false);
                    }}
                    className="flex-1 text-left"
                  >
                    <p className="text-sm font-medium text-slate-800">
                      {r.title}
                      {r.shortcut && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          {r.shortcut}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                      {r.content}
                    </p>
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="mt-0.5 shrink-0 rounded p-1 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
