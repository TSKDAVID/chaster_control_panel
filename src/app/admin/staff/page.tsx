import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StaffTable from "./staff-table";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const { data: staff } = await supabase
    .from("profiles")
    .select("*")
    .eq("company_id", profile.company_id)
    .order("created_at", { ascending: false });

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Staff
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your team members and their roles.
          </p>
        </div>
      </div>

      <StaffTable staff={staff ?? []} />
    </>
  );
}
