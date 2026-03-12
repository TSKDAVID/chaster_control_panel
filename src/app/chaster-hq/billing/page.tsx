import { CreditCard } from "lucide-react";

export default function BillingPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Billing</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Billing management coming soon.
        </p>
      </div>

      <div className="rounded-xl border border-hq-border bg-hq-surface p-12 text-center">
        <CreditCard className="mx-auto h-10 w-10 text-neutral-600" />
        <p className="mt-4 text-sm text-neutral-400">
          This section is under construction. Stripe integration and
          subscription management will be added here.
        </p>
      </div>
    </div>
  );
}
