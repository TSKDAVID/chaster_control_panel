import { fetchAllUsers } from "../queries";
import UsersTable from "./users-table";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const users = await fetchAllUsers(q);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Users</h1>
        <p className="mt-1 text-sm text-neutral-500">Manage every user across all companies.</p>
      </div>
      <UsersTable users={users} initialSearch={q || ""} />
    </div>
  );
}
