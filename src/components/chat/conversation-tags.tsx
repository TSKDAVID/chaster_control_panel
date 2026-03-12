"use client";

import { useState, useEffect, useRef } from "react";
import { Tag, X, Plus, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface TagData {
  id: string;
  name: string;
  color: string;
}

export default function ConversationTags({
  conversationId,
  companyId,
}: {
  conversationId: string;
  companyId: string;
}) {
  const [allTags, setAllTags] = useState<TagData[]>([]);
  const [assignedTagIds, setAssignedTagIds] = useState<Set<string>>(new Set());
  const [showPicker, setShowPicker] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#6b7280");
  const [creatingTag, setCreatingTag] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  const PRESET_COLORS = [
    "#ef4444", "#f59e0b", "#eab308", "#22c55e", "#3b82f6",
    "#8b5cf6", "#ec4899", "#6b7280", "#dc2626", "#10b981",
  ];

  useEffect(() => {
    async function load() {
      const [tagsRes, assignRes] = await Promise.all([
        supabase
          .from("conversation_tags")
          .select("*")
          .eq("company_id", companyId)
          .order("name"),
        supabase
          .from("conversation_tag_assignments")
          .select("tag_id")
          .eq("conversation_id", conversationId),
      ]);
      setAllTags(tagsRes.data || []);
      setAssignedTagIds(new Set((assignRes.data || []).map((a) => a.tag_id)));
    }
    load();
  }, [conversationId, companyId]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function toggleTag(tagId: string) {
    const isAssigned = assignedTagIds.has(tagId);
    if (isAssigned) {
      await supabase
        .from("conversation_tag_assignments")
        .delete()
        .eq("conversation_id", conversationId)
        .eq("tag_id", tagId);
      setAssignedTagIds((prev) => {
        const next = new Set(prev);
        next.delete(tagId);
        return next;
      });
    } else {
      await supabase
        .from("conversation_tag_assignments")
        .insert({ conversation_id: conversationId, tag_id: tagId });
      setAssignedTagIds((prev) => new Set(prev).add(tagId));
    }
  }

  async function createTag() {
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    const { data } = await supabase
      .from("conversation_tags")
      .insert({
        company_id: companyId,
        name: newTagName.trim(),
        color: newTagColor,
      })
      .select()
      .single();
    if (data) {
      setAllTags((prev) => [...prev, data]);
      setNewTagName("");
    }
    setCreatingTag(false);
  }

  async function removeTag(tagId: string) {
    await supabase
      .from("conversation_tag_assignments")
      .delete()
      .eq("conversation_id", conversationId)
      .eq("tag_id", tagId);
    setAssignedTagIds((prev) => {
      const next = new Set(prev);
      next.delete(tagId);
      return next;
    });
  }

  const assignedTags = allTags.filter((t) => assignedTagIds.has(t.id));

  return (
    <div className="relative flex flex-wrap items-center gap-1">
      {assignedTags.map((tag) => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
          style={{ backgroundColor: tag.color }}
        >
          {tag.name}
          <button
            onClick={() => removeTag(tag.id)}
            className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </span>
      ))}

      <div className="relative" ref={pickerRef}>
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[10px] text-slate-500 hover:border-slate-400 hover:text-slate-700 transition-colors"
        >
          <Tag className="h-2.5 w-2.5" />
          Tag
        </button>

        {showPicker && (
          <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <p className="px-2 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Tags
            </p>

            <div className="max-h-40 overflow-y-auto space-y-0.5">
              {allTags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50 transition-colors"
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="text-slate-700 truncate">{tag.name}</span>
                  {assignedTagIds.has(tag.id) && (
                    <Check className="ml-auto h-3 w-3 text-indigo-600 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            <div className="mt-2 border-t border-slate-100 pt-2">
              <p className="px-2 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Create Tag
              </p>
              <div className="flex gap-1">
                <input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Tag name..."
                  className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-300"
                  onKeyDown={(e) => e.key === "Enter" && createTag()}
                />
                <button
                  onClick={createTag}
                  disabled={creatingTag || !newTagName.trim()}
                  className="rounded-lg bg-indigo-600 px-2 py-1 text-white disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1 px-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setNewTagColor(c)}
                    className="h-4 w-4 rounded-full transition-transform hover:scale-125"
                    style={{
                      backgroundColor: c,
                      outline: newTagColor === c ? "2px solid #4f46e5" : "none",
                      outlineOffset: "1px",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
