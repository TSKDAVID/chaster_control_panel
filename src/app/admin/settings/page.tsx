import { createClient } from "@/lib/supabase/server";
import { Building2, Globe, Bell, Shield } from "lucide-react";

export default async function SettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*, companies(*)")
    .eq("id", user!.id)
    .single();

  const companyName = (profile as any)?.companies?.name ?? "Your Company";

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your company and account preferences.
        </p>
      </div>

      <div className="space-y-6">
        {/* Company Info */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Building2 className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Company Information</h2>
          </div>
          <div className="px-6 py-5">
            <div className="grid max-w-lg gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Company Name
                </label>
                <input
                  type="text"
                  defaultValue={companyName}
                  disabled
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 shadow-sm"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Contact support to change your company name.
                </p>
              </div>
            </div>
          </div>
        </div>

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
                <input
                  type="text"
                  defaultValue={profile?.full_name ?? ""}
                  disabled
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 shadow-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  defaultValue={profile?.email ?? ""}
                  disabled
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 shadow-sm"
                />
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

        {/* Notifications placeholder */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Bell className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Notifications</h2>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm text-slate-500">
              Notification preferences coming soon.
            </p>
          </div>
        </div>

        {/* Security placeholder */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Shield className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Security</h2>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm text-slate-500">
              Two-factor authentication and session management coming soon.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
