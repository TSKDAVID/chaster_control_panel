"use client";

import { useState } from "react";
import { Save, Check } from "lucide-react";
import { updatePlatformConfig } from "../actions";

interface ConfigDef {
  key: string;
  label: string;
  type: string;
  description: string;
}

export default function ConfigEditor({ defaults, initialValues }: { defaults: ConfigDef[]; initialValues: Record<string, unknown> }) {
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function handleSave(key: string) {
    setSaving(key);
    const res = await updatePlatformConfig(key, values[key] ?? null);
    if (res.error) alert(res.error);
    else { setSaved(key); setTimeout(() => setSaved(null), 2000); }
    setSaving(null);
  }

  return (
    <div className="space-y-4">
      {defaults.map((config) => {
        const val = values[config.key];
        return (
          <div key={config.key} className="rounded-xl border border-hq-border bg-hq-surface p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1 mr-4">
                <h3 className="text-sm font-semibold text-white">{config.label}</h3>
                <p className="mt-0.5 text-xs text-neutral-500">{config.description}</p>
                <div className="mt-3">
                  {config.type === "boolean" ? (
                    <button
                      onClick={() => {
                        const newVal = !(val === true || val === "true");
                        setValues((prev) => ({ ...prev, [config.key]: newVal }));
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        val === true || val === "true" ? "bg-hq-crimson" : "bg-neutral-700"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                        val === true || val === "true" ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  ) : config.type === "number" ? (
                    <input
                      type="number"
                      value={val !== undefined && val !== null ? String(val) : ""}
                      onChange={(e) => setValues((prev) => ({ ...prev, [config.key]: Number(e.target.value) }))}
                      className="w-32 rounded-lg border border-hq-border bg-hq-bg px-3 py-1.5 text-sm text-neutral-200 focus:border-hq-crimson focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={val !== undefined && val !== null ? String(val) : ""}
                      onChange={(e) => setValues((prev) => ({ ...prev, [config.key]: e.target.value }))}
                      className="w-full max-w-md rounded-lg border border-hq-border bg-hq-bg px-3 py-1.5 text-sm text-neutral-200 focus:border-hq-crimson focus:outline-none"
                    />
                  )}
                </div>
              </div>
              <button
                onClick={() => handleSave(config.key)}
                disabled={saving === config.key}
                className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-hq-crimson/20 px-3 py-1.5 text-xs font-medium text-hq-crimson transition-colors hover:bg-hq-crimson/30 disabled:opacity-50"
              >
                {saved === config.key ? <Check className="h-3 w-3" /> : <Save className="h-3 w-3" />}
                {saved === config.key ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
