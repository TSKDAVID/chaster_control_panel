"use client";

import { useState, useEffect } from "react";
import { StickyNote, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Note {
  id: string;
  content: string;
  author_id: string;
  created_at: string;
  author_name?: string;
}

export default function InternalNotes({
  conversationId,
  currentUserId,
}: {
  conversationId: string;
  currentUserId: string;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("conversation_notes")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const authorIds = [...new Set(data.map((n) => n.author_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", authorIds);

        const nameMap = new Map(profiles?.map((p) => [p.id, p.full_name]) || []);
        setNotes(
          data.map((n) => ({ ...n, author_name: nameMap.get(n.author_id) || "Unknown" }))
        );
      } else {
        setNotes([]);
      }
    }
    load();
  }, [conversationId]);

  async function handleAdd() {
    if (!newNote.trim()) return;
    setIsAdding(true);

    const { data } = await supabase
      .from("conversation_notes")
      .insert({
        conversation_id: conversationId,
        author_id: currentUserId,
        content: newNote.trim(),
      })
      .select()
      .single();

    if (data) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", currentUserId)
        .single();

      setNotes((prev) => [
        { ...data, author_name: profile?.full_name || "You" },
        ...prev,
      ]);
      setNewNote("");
    }
    setIsAdding(false);
  }

  async function handleDelete(noteId: string) {
    await supabase.from("conversation_notes").delete().eq("id", noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  return (
    <div className="border-t border-slate-200 bg-amber-50/50">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-2 px-4 py-2 text-xs font-medium text-amber-700 hover:bg-amber-100/50 transition-colors"
      >
        <StickyNote className="h-3.5 w-3.5" />
        Internal Notes {notes.length > 0 && `(${notes.length})`}
        <span className="ml-auto text-amber-500">{expanded ? "▾" : "▸"}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-3 space-y-2">
          {/* Add note input */}
          <div className="flex gap-2">
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a private note..."
              rows={2}
              className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
            />
            <button
              onClick={handleAdd}
              disabled={isAdding || !newNote.trim()}
              className="self-end rounded-lg bg-amber-500 p-2 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Notes list */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {notes.map((note) => (
              <div
                key={note.id}
                className="group relative rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"
              >
                <p className="text-xs text-slate-700 whitespace-pre-wrap pr-6">
                  {note.content}
                </p>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-amber-600">
                  <span className="font-medium">{note.author_name}</span>
                  <span>·</span>
                  <span>{timeAgo(note.created_at)}</span>
                </div>
                {note.author_id === currentUserId && (
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="absolute right-2 top-2 hidden group-hover:block text-amber-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
            {notes.length === 0 && (
              <p className="text-center text-[10px] text-amber-400 py-2">
                No notes yet. Add one above.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
