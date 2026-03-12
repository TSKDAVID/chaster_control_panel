import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HqSidebar from "@/components/hq-sidebar";

export const metadata = {
  title: "Chaster HQ — Super Admin",
};

export default async function ChasterHqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Double-check super-admin access at layout level
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const ownerEmail = process.env.SUPER_ADMIN_EMAIL;
  const isSuperAdmin =
    profile.role === "super-admin" ||
    (ownerEmail && profile.email === ownerEmail);

  if (!isSuperAdmin) redirect("/dashboard");

  return (
    <div className="flex h-screen overflow-hidden bg-hq-bg">
      <HqSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
