"use client";

import { useState } from "react";
import { Plus, X, Trash2, Megaphone } from "lucide-react";
import { createAnnouncement, deleteAnnouncement } from "../actions";
import type { SystemAnnouncement } from "@/lib/supabase/types";

export default function AnnouncementsManager({ announcements }: { announcements: SystemAnnouncement[] }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleCreate() {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    const res = await createAnnouncement({
      title: title.trim(),
      content: content.trim(),
      companyId: companyId.trim() || null,
      expiresAt: expiresAt || null,
    });
    if (res.error) alert(res.error);
    else { setTitle(""); setContent(""); setCompanyId(""); setExpiresAt(""); setShowForm(false); }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    setDeleting(id);
    await deleteAnnouncement(id);
    setDeleting(null);
  }

  return (
    <>
      <button onClick={() => setShowForm(!showForm)}
        className="mb-6 inline-flex items-center gap-2 rounded-lg bg-hq-crimson px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-hq-crimson-hover">
        {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        {showForm ? "Cancel" : "New Announcement"}
      </button>

      {showForm && (
        <div className="mb-6 rounded-xl border border-hq-border bg-hq-surface p-5 space-y-4">
          <input type="text" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-hq-border bg-hq-bg px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-hq-crimson focus:outline-none" />
          <textarea placeholder="Content..." value={content} onChange={(e) => setContent(e.target.value)} rows={3}
            className="w-full resize-none rounded-lg border border-hq-border bg-hq-bg px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-hq-crimson focus:outline-none" />
          <div className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="Company ID (blank = all companies)" value={companyId} onChange={(e) => setCompanyId(e.target.value)}
              className="rounded-lg border border-hq-border bg-hq-bg px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-hq-crimson focus:outline-none" />
            <input type="datetime-local" placeholder="Expires at (optional)" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)}
              className="rounded-lg border border-hq-border bg-hq-bg px-3 py-2 text-sm text-neutral-200 focus:border-hq-crimson focus:outline-none" />
          </div>
          <button onClick={handleCreate} disabled={saving || !title.trim() || !content.trim()}
            className="rounded-lg bg-hq-crimson px-4 py-2 text-sm font-medium text-white hover:bg-hq-crimson-hover disabled:opacity-50">
            {saving ? "Sending..." : "Send Announcement"}
          </button>
        </div>
      )}

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="rounded-xl border border-hq-border bg-hq-surface p-12 text-center">
            <Megaphone className="mx-auto h-10 w-10 text-neutral-600" />
            <p className="mt-3 text-sm text-neutral-500">No announcements yet.</p>
          </div>
        ) : announcements.map((a) => (
          <div key={a.id} className={`rounded-xl border bg-hq-surface p-5 ${a.is_active ? "border-hq-border" : "border-hq-border/50 opacity-50"}`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">{a.title}</h3>
                <p className="mt-1 text-sm text-neutral-400">{a.content}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-neutral-600">
                  <span>{new Date(a.created_at).toLocaleDateString()}</span>
                  <span>{a.company_id ? `Company: ${a.company_id.slice(0, 8)}...` : "All Companies"}</span>
                  {a.expires_at && <span>Expires: {new Date(a.expires_at).toLocaleDateString()}</span>}
                  {!a.is_active && <span className="text-red-400">Deactivated</span>}
                </div>
              </div>
              {a.is_active && (
                <button onClick={() => handleDelete(a.id)} disabled={deleting === a.id}
                  className="rounded p-1.5 text-neutral-500 hover:bg-red-950/50 hover:text-red-400 disabled:opacity-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
