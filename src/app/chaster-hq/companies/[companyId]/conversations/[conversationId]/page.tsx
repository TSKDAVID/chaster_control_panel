import Link from "next/link";
import { ArrowLeft, Eye } from "lucide-react";
import { fetchConversationMessages } from "../../../../queries";

export default async function ConversationViewerPage({ params }: { params: Promise<{ companyId: string; conversationId: string }> }) {
  const { companyId, conversationId } = await params;
  const { conversation, messages, senders } = await fetchConversationMessages(conversationId);

  if (!conversation) {
    return <p className="text-neutral-400 py-20 text-center">Conversation not found.</p>;
  }

  return (
    <div>
      <Link href={`/chaster-hq/companies/${companyId}`} className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-300 mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to Company
      </Link>

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-hq-crimson-muted/40">
          <Eye className="h-5 w-5 text-red-400" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">{conversation.customer_name}</h1>
          <p className="text-xs text-neutral-500">{conversation.customer_email} &middot; {conversation.status} &middot; {messages.length} messages</p>
        </div>
        <span className="ml-auto rounded-full bg-hq-crimson-muted/30 px-3 py-1 text-[10px] font-medium text-red-400 uppercase tracking-wider">
          Read-Only Monitor
        </span>
      </div>

      <div className="rounded-xl border border-hq-border bg-hq-surface overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-neutral-500 py-10">No messages.</p>
          ) : (
            messages.map((msg) => {
              const isStaff = msg.sender_type === "staff" || msg.sender_type === "admin";
              const senderName = msg.sender_id ? senders[msg.sender_id] || "Unknown" : conversation.customer_name;
              return (
                <div key={msg.id} className={`flex flex-col ${isStaff ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                    isStaff ? "bg-hq-crimson-muted/30 text-neutral-200" : "border border-hq-border bg-hq-sidebar text-neutral-300"
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  <p className="mt-1 text-[10px] text-neutral-600">
                    {senderName} ({msg.sender_type}) &middot; {new Date(msg.created_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
