"use client";

import { useEffect, useState } from "react";
import { Palette, Save, Check, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

const colorOptions = [
  "#4f46e5",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#db2777",
  "#0f172a",
];

export default function WidgetCustomize({ profile }: { profile: Profile }) {
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");
  const [welcomeMessage, setWelcomeMessage] = useState(
    "Hi! How can we help you today?"
  );
  const [position, setPosition] = useState<"bottom-right" | "bottom-left">(
    "bottom-right"
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("widget_settings")
        .select("*")
        .eq("company_id", profile.company_id)
        .single();
      if (data) {
        setPrimaryColor(data.primary_color);
        setWelcomeMessage(data.welcome_message);
        setPosition(data.position as "bottom-right" | "bottom-left");
      }
      setLoaded(true);
    }
    load();
  }, [profile.company_id]);

  async function handleSave() {
    setSaving(true);
    const supabase = createClient();
    await supabase.from("widget_settings").upsert(
      {
        company_id: profile.company_id,
        primary_color: primaryColor,
        welcome_message: welcomeMessage,
        position,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "company_id" }
    );
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!loaded) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
        <Palette className="h-5 w-5 text-slate-400" />
        <h2 className="font-semibold text-slate-900">Widget Appearance</h2>
      </div>
      <div className="px-6 py-5">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Settings */}
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Brand Color
              </label>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    onClick={() => setPrimaryColor(color)}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      primaryColor === color
                        ? "border-slate-900 scale-110"
                        : "border-transparent hover:scale-105"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-8 w-8 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Welcome Message
              </label>
              <textarea
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                rows={2}
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Position
              </label>
              <div className="flex gap-2">
                {(["bottom-right", "bottom-left"] as const).map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setPosition(pos)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                      position === pos
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {pos === "bottom-right" ? "Bottom Right" : "Bottom Left"}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              {saved ? (
                <Check className="h-4 w-4" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saved ? "Saved" : saving ? "Saving..." : "Save Settings"}
            </button>
          </div>

          {/* Preview */}
          <div className="flex items-end justify-center rounded-lg bg-slate-50 p-6">
            <div className="w-64">
              <div
                className="rounded-t-xl px-4 py-3 text-white text-sm font-medium"
                style={{ backgroundColor: primaryColor }}
              >
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Chat with us
                </div>
              </div>
              <div className="rounded-b-xl border border-t-0 border-slate-200 bg-white p-4">
                <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                  {welcomeMessage}
                </div>
                <div className="mt-3 flex gap-2">
                  <div className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-400">
                    Type a message...
                  </div>
                  <div
                    className="rounded-lg px-3 py-1.5 text-xs text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Send
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
