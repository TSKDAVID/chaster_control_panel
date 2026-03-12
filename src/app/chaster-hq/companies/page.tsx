import { fetchCompaniesWithStats } from "../queries";
import CompaniesTable from "./companies-table";

export default async function CompaniesPage() {
  const { companies, error } = await fetchCompaniesWithStats();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Companies</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Manage every company on the platform.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <CompaniesTable companies={companies} />
    </div>
  );
}
