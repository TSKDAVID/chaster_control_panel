"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  Bell,
  Shield,
  Building2,
  Save,
  Check,
  KeyRound,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import BusinessHoursManager from "./business-hours-manager";
import AssignmentRules from "./assignment-rules";
import CannedResponsesManager from "./canned-responses-manager";
import DataExport from "./data-export";

export default function SettingsPanel({ profile }: { profile: Profile }) {
  // Account
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  // Company
  const [companyName, setCompanyName] = useState("");
  const [companyLoaded, setCompanyLoaded] = useState(false);
  const [savingCompany, setSavingCompany] = useState(false);
  const [companySaved, setCompanySaved] = useState(false);

  // Password
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Notifications
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [soundNotifs, setSoundNotifs] = useState(true);

  // Load company name on mount
  useEffect(() => {
    async function loadCompany() {
      const supabase = createClient();
      const { data } = await supabase
        .from("companies")
        .select("name")
        .eq("id", profile.company_id)
        .single();
      if (data) {
        setCompanyName(data.name);
        setCompanyLoaded(true);
      }
    }
    loadCompany();
  }, [profile.company_id]);

  const handleSaveName = async () => {
    if (!fullName.trim() || savingName) return;
    setSavingName(true);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() })
      .eq("id", profile.id);
    setSavingName(false);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSaveCompany = async () => {
    if (!companyName.trim() || savingCompany) return;
    setSavingCompany(true);
    const supabase = createClient();
    await supabase
      .from("companies")
      .update({ name: companyName.trim() })
      .eq("id", profile.company_id);
    setSavingCompany(false);
    setCompanySaved(true);
    setTimeout(() => setCompanySaved(false), 2000);
  };

  const handleChangePassword = async () => {
    if (savingPassword) return;
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({
        type: "error",
        text: "Password must be at least 6 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSavingPassword(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setPasswordMsg({ type: "error", text: error.message });
    } else {
      setPasswordMsg({
        type: "success",
        text: "Password updated successfully.",
      });
      setNewPassword("");
      setConfirmPassword("");
    }
    setSavingPassword(false);
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out and request account deletion? This action cannot be undone."
    );
    if (!confirmed) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your account, company, and preferences.
          </p>
        </div>

        <div className="space-y-6">
          {/* Account */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
              <Globe className="h-5 w-5 text-slate-400" />
              <h2 className="font-semibold text-slate-900">Account</h2>
            </div>
            <div className="px-6 py-5">
              <div className="grid max-w-lg gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      onClick={handleSaveName}
                      disabled={savingName || fullName.trim() === profile.full_name}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {nameSaved ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {nameSaved ? "Saved" : "Save"}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    defaultValue={profile?.email ?? ""}
                    disabled
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-500 shadow-sm"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Email cannot be changed from here.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Role
                  </label>
                  <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                    {profile?.role ?? "admin"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Company */}
          {profile.role === "admin" && (
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
                <Building2 className="h-5 w-5 text-slate-400" />
                <h2 className="font-semibold text-slate-900">Company</h2>
              </div>
              <div className="px-6 py-5">
                <div className="grid max-w-lg gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Company Name
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={companyLoaded ? "" : "Loading..."}
                        disabled={!companyLoaded}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
                      />
                      <button
                        onClick={handleSaveCompany}
                        disabled={savingCompany || !companyName.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {companySaved ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {companySaved ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Company ID
                    </label>
                    <input
                      type="text"
                      value={profile.company_id}
                      disabled
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-500 shadow-sm"
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      Use this ID in the chat widget embed code.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
              <Bell className="h-5 w-5 text-slate-400" />
              <h2 className="font-semibold text-slate-900">Notifications</h2>
            </div>
            <div className="px-6 py-5">
              <div className="space-y-4">
                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Email notifications
                    </p>
                    <p className="text-xs text-slate-500">
                      Get notified about new messages via email.
                    </p>
                  </div>
                  <button
                    onClick={() => setEmailNotifs(!emailNotifs)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      emailNotifs ? "bg-indigo-600" : "bg-slate-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                        emailNotifs ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>
                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Sound alerts
                    </p>
                    <p className="text-xs text-slate-500">
                      Play a sound when new messages arrive.
                    </p>
                  </div>
                  <button
                    onClick={() => setSoundNotifs(!soundNotifs)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      soundNotifs ? "bg-indigo-600" : "bg-slate-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                        soundNotifs ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
              <Shield className="h-5 w-5 text-slate-400" />
              <h2 className="font-semibold text-slate-900">Security</h2>
            </div>
            <div className="px-6 py-5">
              <div className="grid max-w-lg gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    <KeyRound className="mr-1 inline h-4 w-4" />
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                {passwordMsg && (
                  <p
                    className={`rounded-lg px-3 py-2 text-sm ${
                      passwordMsg.type === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {passwordMsg.text}
                  </p>
                )}
                <button
                  onClick={handleChangePassword}
                  disabled={savingPassword || !newPassword}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="rounded-xl border border-red-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-red-200 px-6 py-4">
              <Trash2 className="h-5 w-5 text-red-400" />
              <h2 className="font-semibold text-red-700">Danger Zone</h2>
            </div>
            <div className="px-6 py-5">
              <p className="mb-3 text-sm text-slate-600">
                Once you delete your account, there is no going back. Please be
                certain.
              </p>
              <button
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
