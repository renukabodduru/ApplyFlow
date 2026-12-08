import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ApplyFlowLogo } from "@/components/layout/logo";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function ProtectedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { isConfigured } = getSupabaseConfig();

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex flex-col items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-stone-200 bg-white p-8 shadow-sm space-y-4">
          <ApplyFlowLogo />
          <h1 className="text-xl font-semibold text-zinc-900">
            Connect Supabase to unlock your workspace
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            ApplyFlow stores user accounts, job applications, follow-ups, and resumes in Supabase PostgreSQL with Row Level Security.
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-zinc-700">
            <li>
              Copy <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">.env.example</code> to{" "}
              <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">.env.local</code> and add your Supabase URL & keys.
            </li>
            <li>
              Run <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">supabase/migrations/0001_initial_schema.sql</code> in the Supabase SQL Editor.
            </li>
            <li>Restart the Next.js server and sign up at <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">/signup</code>.</li>
          </ol>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null;

  return (
    <AppShell userEmail={user.email} userName={userName}>
      {children}
    </AppShell>
  );
}
