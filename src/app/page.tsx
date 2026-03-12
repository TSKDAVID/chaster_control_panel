import Link from "next/link";
import { MessageSquare, Shield, Users, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-indigo-600" />
            <span className="text-xl font-bold text-slate-900">Chaster</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700">
            <Zap className="h-3.5 w-3.5" />
            Real-time multi-tenant chat
          </div>
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-slate-900">
            Customer support
            <br />
            <span className="text-indigo-600">built for teams</span>
          </h1>
          <p className="mb-10 text-lg text-slate-500">
            Manage conversations across your entire organization with real-time
            messaging, role-based access, and complete data isolation between
            companies.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/signup"
              className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Start Free Trial
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mx-auto mt-24 grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
              <Shield className="h-5 w-5 text-indigo-600" />
            </div>
            <h3 className="mb-2 font-semibold text-slate-900">
              Data Isolation
            </h3>
            <p className="text-sm text-slate-500">
              Row-level security ensures complete tenant isolation. Company A
              never sees Company B&apos;s data.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
              <Users className="h-5 w-5 text-indigo-600" />
            </div>
            <h3 className="mb-2 font-semibold text-slate-900">
              Team Management
            </h3>
            <p className="text-sm text-slate-500">
              Admins manage staff, assign conversations, and oversee all support
              operations.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
              <Zap className="h-5 w-5 text-indigo-600" />
            </div>
            <h3 className="mb-2 font-semibold text-slate-900">
              Real-time Chat
            </h3>
            <p className="text-sm text-slate-500">
              Instant message delivery with typing indicators and read receipts
              powered by Supabase Realtime.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-400">
        &copy; {new Date().getFullYear()} Chaster. All rights reserved.
      </footer>
    </div>
  );
}
