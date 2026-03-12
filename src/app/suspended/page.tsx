import { ShieldX } from "lucide-react";

export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950">
      <div className="max-w-md text-center px-6">
        <ShieldX className="mx-auto h-16 w-16 text-red-500" />
        <h1 className="mt-6 text-2xl font-bold text-white">Account Suspended</h1>
        <p className="mt-3 text-sm text-neutral-400">
          Your account has been suspended by a platform administrator.
          If you believe this is an error, please contact support.
        </p>
        <a
          href="/login"
          className="mt-8 inline-block rounded-lg bg-neutral-800 px-5 py-2.5 text-sm font-medium text-neutral-300 hover:bg-neutral-700 transition-colors"
        >
          Back to Login
        </a>
      </div>
    </div>
  );
}
