import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BarChart3,
  FileText,
  Kanban,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { ApplyFlowLogo } from "@/components/layout/logo";
import { getSupabaseConfig } from "@/lib/supabase/config";

const FEATURES = [
  {
    icon: Kanban,
    title: "Pipeline Kanban Board",
    description:
      "Move opportunities smoothly from Saved to Offer across 8 clear application stages with instant persistence.",
    tint: "bg-orange-50 text-orange-600 border-orange-100",
  },
  {
    icon: BellRing,
    title: "Follow-Up Reminders",
    description:
      "Surface overdue and upcoming recruiter check-ins before great opportunities slip through the cracks.",
    tint: "bg-amber-50 text-amber-700 border-amber-100",
  },
  {
    icon: FileText,
    title: "Resume Version Control",
    description:
      "Organize tailored resumes by role category and track exactly which version was submitted to each company.",
    tint: "bg-sky-50 text-sky-700 border-sky-100",
  },
  {
    icon: BarChart3,
    title: "Real Pipeline Analytics",
    description:
      "Measure interview conversion rates, platform performance, and weekly momentum from your real application records.",
    tint: "bg-violet-50 text-violet-700 border-violet-100",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & Row-Level Security",
    description:
      "Your job search stays private with per-user database isolation, encrypted resume storage, and full data deletion.",
    tint: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    icon: Sparkles,
    title: "AI & Extension-Ready Core",
    description:
      "Clean API token architecture for future browser capture and structured interfaces ready for AI job matching.",
    tint: "bg-stone-100 text-zinc-700 border-stone-200",
  },
];

export default function LandingPage() {
  const { isConfigured } = getSupabaseConfig();

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F7]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <ApplyFlowLogo />
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-stone-100 hover:text-zinc-900 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 transition-colors"
            >
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {!isConfigured ? (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6">
            <div className="rounded-2xl border border-orange-200 bg-orange-50/70 px-4 py-3 text-sm text-orange-900">
              <span className="font-semibold">Setup notice:</span> Connect your Supabase project in{" "}
              <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs font-mono">
                .env.local
              </code>{" "}
              and run{" "}
              <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs font-mono">
                supabase/migrations/0001_initial_schema.sql
              </code>{" "}
              to enable authentication and live persistence.
            </div>
          </div>
        ) : null}

        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20">
          <div className="max-w-3xl animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-orange-50/80 px-3 py-1 text-xs font-medium text-orange-800">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              Centralized Job Search Workspace
            </div>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Bring calm clarity to every job application.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              ApplyFlow replaces messy spreadsheets and forgotten tabs with a focused workspace for students, fresh graduates, and active job seekers. Track stages, resume versions, and follow-ups in one place.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/signup"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-orange-500 px-6 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition-colors"
              >
                Create free workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 text-sm font-medium text-zinc-800 shadow-2xs hover:bg-stone-50 transition-colors"
              >
                Open workspace
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                8-stage Kanban & table views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Private per-user PostgreSQL RLS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Extension-ready capture API
              </span>
            </div>
          </div>

          {/* Preview Shell */}
          <div className="mt-14 rounded-3xl border border-stone-200/90 bg-white p-4 sm:p-6 shadow-[0_12px_40px_-16px_rgba(24,24,27,0.08)]">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
                <span className="ml-2 text-xs font-medium text-zinc-400">
                  applyflow.app/board
                </span>
              </div>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-orange-700 border border-orange-100">
                Pipeline Preview
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  stage: "Applied",
                  pill: "bg-sky-50 text-sky-800 border-sky-200",
                  cards: [
                    { company: "Linear", role: "Product Engineer Intern", date: "Dec 4" },
                    { company: "Vercel", role: "Frontend Engineer, New Grad", date: "Dec 6" },
                  ],
                },
                {
                  stage: "Under Review",
                  pill: "bg-violet-50 text-violet-800 border-violet-200",
                  cards: [
                    { company: "Stripe", role: "Software Engineer Intern", date: "Dec 1" },
                  ],
                },
                {
                  stage: "Interview",
                  pill: "bg-orange-50 text-orange-800 border-orange-200",
                  cards: [
                    { company: "Figma", role: "Systems Engineer I", date: "Nov 28" },
                    { company: "Notion", role: "Full-Stack Graduate", date: "Dec 2" },
                  ],
                },
                {
                  stage: "Offer",
                  pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
                  cards: [
                    { company: "Datadog", role: "Cloud Engineer Intern", date: "Nov 19" },
                  ],
                },
              ].map((col) => (
                <div
                  key={col.stage}
                  className="rounded-2xl border border-stone-100 bg-[#FAF9F7] p-3"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${col.pill}`}
                    >
                      {col.stage}
                    </span>
                    <span className="text-xs font-mono text-zinc-400">
                      {col.cards.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {col.cards.map((card) => (
                      <div
                        key={`${card.company}-${card.role}`}
                        className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs"
                      >
                        <p className="text-xs font-semibold text-zinc-900">
                          {card.company}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-600">{card.role}</p>
                        <p className="mt-2 text-[11px] font-mono text-zinc-400">
                          Applied {card.date}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
          <div className="mb-10 max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              Designed for high-signal job searching
            </h2>
            <p className="mt-2.5 text-sm text-zinc-600 sm:text-base">
              Every module is backed by your real application database—no clutter, no guesswork.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-stone-200/85 bg-white p-6 shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feature.tint}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-zinc-900">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <ApplyFlowLogo />
          <p>Built for focused job seekers, fresh graduates, and students.</p>
        </div>
      </footer>
    </div>
  );
}
