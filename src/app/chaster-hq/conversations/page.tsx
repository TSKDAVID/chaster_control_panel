import { fetchGlobalConversations } from "../queries";
import GlobalConversationsTable from "./conversations-table";

export default async function GlobalConversationsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const conversations = await fetchGlobalConversations(q);
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">All Conversations</h1>
        <p className="mt-1 text-sm text-neutral-500">Monitor every conversation across the entire platform.</p>
      </div>
      <GlobalConversationsTable conversations={conversations} initialSearch={q || ""} />
    </div>
  );
}
