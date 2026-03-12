"use client";

import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function CsatDisplay({
  conversationId,
}: {
  conversationId: string;
}) {
  const [rating, setRating] = useState<{
    rating: number;
    feedback: string | null;
    created_at: string;
  } | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("csat_ratings")
        .select("rating, feedback, created_at")
        .eq("conversation_id", conversationId)
        .single();
      if (data) setRating(data);
    }
    load();
  }, [conversationId]);

  if (!rating) return null;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            className={`h-3.5 w-3.5 ${
              s <= rating.rating
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300"
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-emerald-700">
        Customer rated {rating.rating}/5
      </span>
      {rating.feedback && (
        <span className="text-xs text-slate-500 italic truncate max-w-[200px]">
          &ldquo;{rating.feedback}&rdquo;
        </span>
      )}
    </div>
  );
}
