"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { JOB_PLATFORMS } from "@/lib/constants";
import { formatDate, safeExternalUrl } from "@/lib/utils";
import {
  APPLICATION_STATUSES,
  WORK_MODES,
  type Application,
} from "@/types/database";

function ApplicationsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [workModeFilter, setWorkModeFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);

  const isNewFromParam = searchParams.get("new") === "1";
  const effectiveFormOpen = formOpen || isNewFromParam;
  const effectiveEditingApp = isNewFromParam ? null : editingApp;

  const applicationsQuery = useQuery({
    queryKey: [
      "applications",
      { search, statusFilter, platformFilter, workModeFilter },
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (platformFilter) params.set("platform", platformFilter);
      if (workModeFilter) params.set("workMode", workModeFilter);

      const res = await fetch(`/api/applications?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load applications");
      return json as { applications: Application[] };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete application");
      return json;
    },
    onSuccess: () => {
      toast.success("Application deleted");
      setDeletingApp(null);
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const apps = applicationsQuery.data?.applications ?? [];
  const hasFilters = Boolean(
    search.trim() || statusFilter || platformFilter || workModeFilter
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Applications
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Search, filter, and manage every role you have saved or applied to.
          </p>
        </div>
        <Button
          variant="accent"
          onClick={() => {
            setEditingApp(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Application
        </Button>
      </div>

      {/* Filters Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search company, role, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            aria-label="Filter by platform"
          >
            <option value="">All platforms</option>
            {JOB_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Select
              value={workModeFilter}
              onChange={(e) => setWorkModeFilter(e.target.value)}
              aria-label="Filter by work mode"
            >
              <option value="">All work modes</option>
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
            {hasFilters ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setPlatformFilter("");
                  setWorkModeFilter("");
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Applications List */}
      {applicationsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : applicationsQuery.isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-700">
            {applicationsQuery.error instanceof Error
              ? applicationsQuery.error.message
              : "Failed to load applications"}
          </p>
        </Card>
      ) : apps.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={
            hasFilters
              ? "No matching applications"
              : "No job applications yet"
          }
          description={
            hasFilters
              ? "Try clearing or adjusting your search and filters."
              : "Add your first job application to track status changes, follow-ups, and resume versions."
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setPlatformFilter("");
                  setWorkModeFilter("");
                }}
              >
                Reset filters
              </Button>
            ) : (
              <Button
                variant="accent"
                onClick={() => {
                  setEditingApp(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Application
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-[#FAF9F7] text-xs font-medium text-zinc-500">
                <tr>
                  <th className="px-5 py-3.5">Role & Company</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Platform</th>
                  <th className="px-4 py-3.5">Applied</th>
                  <th className="px-4 py-3.5">Resume</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {apps.map((app) => {
                  const externalUrl = safeExternalUrl(app.job_url);
                  return (
                    <tr
                      key={app.id}
                      className="transition-colors hover:bg-stone-50/70"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/applications/${app.id}`}
                          className="font-semibold text-zinc-900 hover:text-orange-600 transition-colors"
                        >
                          {app.job_title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                          <span className="font-medium text-zinc-700">
                            {app.company}
                          </span>
                          {app.location ? <span>• {app.location}</span> : null}
                          {app.work_mode ? <span>• {app.work_mode}</span> : null}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-600">
                        {app.platform}
                      </td>
                      <td className="px-4 py-4 text-xs font-mono text-zinc-500 whitespace-nowrap">
                        {formatDate(app.applied_date)}
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-600">
                        {app.resume ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-0.5 text-xs text-zinc-700">
                            <FileText className="h-3 w-3 text-zinc-500" />
                            {app.resume.title}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {externalUrl ? (
                            <a
                              href={externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open job posting"
                              className="rounded-lg p-1.5 text-zinc-400 hover:bg-stone-100 hover:text-zinc-700"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            aria-label="Edit application"
                            onClick={() => {
                              setEditingApp(app);
                              setFormOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-stone-100 hover:text-zinc-700 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete application"
                            onClick={() => setDeletingApp(app)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ApplicationFormDialog
        open={effectiveFormOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingApp(null);
          if (isNewFromParam) {
            router.replace("/applications");
          }
        }}
        application={effectiveEditingApp}
      />

      <ConfirmDialog
        open={Boolean(deletingApp)}
        onClose={() => setDeletingApp(null)}
        onConfirm={() => {
          if (deletingApp) deleteMutation.mutate(deletingApp.id);
        }}
        title="Delete application"
        description={`Are you sure you want to delete "${deletingApp?.job_title}" at "${deletingApp?.company}"? Linked follow-ups and activity events will also be removed.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <ApplicationsContent />
    </Suspense>
  );
}
