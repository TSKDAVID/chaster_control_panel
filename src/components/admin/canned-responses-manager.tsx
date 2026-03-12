"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Loader2,
  MessageSquareText,
  Search,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, CannedResponse } from "@/lib/supabase/types";

export default function CannedResponsesManager({
  profile,
}: {
  profile: Profile;
}) {
  const [responses, setResponses] = useState<CannedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    shortcut: "",
  });
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  async function fetchResponses() {
    const { data } = await supabase
      .from("canned_responses")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("title");
    setResponses(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    fetchResponses();
  }, [profile.company_id]);

  async function handleCreate() {
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    await supabase.from("canned_responses").insert({
      company_id: profile.company_id,
      title: form.title.trim(),
      content: form.content.trim(),
      shortcut: form.shortcut.trim() || null,
      created_by: profile.id,
    });
    setSaving(false);
    setForm({ title: "", content: "", shortcut: "" });
    setShowCreate(false);
    fetchResponses();
  }

  async function handleUpdate(id: string) {
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    await supabase
      .from("canned_responses")
      .update({
        title: form.title.trim(),
        content: form.content.trim(),
        shortcut: form.shortcut.trim() || null,
      })
      .eq("id", id);
    setSaving(false);
    setEditing(null);
    setForm({ title: "", content: "", shortcut: "" });
    fetchResponses();
  }

  async function handleDelete(id: string) {
    await supabase.from("canned_responses").delete().eq("id", id);
    fetchResponses();
  }

  function startEdit(r: CannedResponse) {
    setEditing(r.id);
    setForm({
      title: r.title,
      content: r.content,
      shortcut: r.shortcut ?? "",
    });
    setShowCreate(false);
  }

  const filtered = responses.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.content.toLowerCase().includes(search.toLowerCase()) ||
      (r.shortcut?.toLowerCase().includes(search.toLowerCase()) ?? false)
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <MessageSquareText className="h-5 w-5 text-slate-400" />
            <div>
              <h2 className="font-semibold text-slate-900">Saved Replies</h2>
              <p className="text-xs text-slate-500">
                {responses.length} response{responses.length !== 1 ? "s" : ""}
                &mdash; staff can use these in chat with shortcuts
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setShowCreate(true);
              setEditing(null);
              setForm({ title: "", content: "", shortcut: "" });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Reply
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 border-b border-slate-100">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search replies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        {/* Create Form */}
        {showCreate && (
          <div className="border-b border-slate-200 bg-indigo-50/30 px-6 py-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Create new saved reply
            </h3>
            <div className="space-y-3">
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Title (e.g. Greeting)"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <input
                  type="text"
                  placeholder="Shortcut (e.g. /hello)"
                  value={form.shortcut}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, shortcut: e.target.value }))
                  }
                  className="w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <textarea
                placeholder="Reply content..."
                value={form.content}
                onChange={(e) =>
                  setForm((f) => ({ ...f, content: e.target.value }))
                }
                rows={3}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCreate}
                  disabled={saving || !form.title.trim() || !form.content.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save
                </button>
                <button
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* List */}
        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="px-6 py-8 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-400">
              {search
                ? "No replies match your search."
                : "No saved replies yet. Create one to get started."}
            </div>
          ) : (
            filtered.map((r) => (
              <div key={r.id} className="px-6 py-4">
                {editing === r.id ? (
                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, title: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                      <input
                        type="text"
                        value={form.shortcut}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, shortcut: e.target.value }))
                        }
                        placeholder="Shortcut"
                        className="w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    </div>
                    <textarea
                      value={form.content}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, content: e.target.value }))
                      }
                      rows={3}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdate(r.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {saving ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Save className="h-3 w-3" />
                        )}
                        Update
                      </button>
                      <button
                        onClick={() => {
                          setEditing(null);
                          setForm({ title: "", content: "", shortcut: "" });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {r.title}
                        </p>
                        {r.shortcut && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-500">
                            {r.shortcut}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-600 whitespace-pre-wrap line-clamp-2">
                        {r.content}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(r)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                        title="Edit"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
