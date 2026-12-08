"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BellRing,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cn,
  formatDate,
  formatRelativeTime,
  getTodayISODate,
  isDateOverdue,
  safeExternalUrl,
} from "@/lib/utils";
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationEvent,
  type ApplicationStatus,
  type FollowUp,
} from "@/types/database";

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id;

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [followUpTitle, setFollowUpTitle] = useState("");
  const [followUpDate, setFollowUpDate] = useState(getTodayISODate());

  const detailQuery = useQuery({
    queryKey: ["application", id],
    queryFn: async () => {
      const res = await fetch(`/api/applications/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Application not found");
      return json as {
        application: Application;
        followUps: FollowUp[];
        events: ApplicationEvent[];
      };
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (status: ApplicationStatus) => {
      const res = await fetch(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update status");
      return json;
    },
    onSuccess: () => {
      toast.success("Status updated");
      queryClient.invalidateQueries({ queryKey: ["application", id] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete application");
      return json;
    },
    onSuccess: () => {
      toast.success("Application deleted");
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      router.push("/applications");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createFollowUpMutation = useMutation({
    mutationFn: async (e: FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: id,
          title: followUpTitle,
          due_date: followUpDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add follow-up");
      return json;
    },
    onSuccess: () => {
      toast.success("Follow-up scheduled");
      setFollowUpTitle("");
      queryClient.invalidateQueries({ queryKey: ["application", id] });
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleFollowUpMutation = useMutation({
    mutationFn: async ({
      followUpId,
      completed,
    }: {
      followUpId: string;
      completed: boolean;
    }) => {
      const res = await fetch(`/api/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update follow-up");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["application", id] });
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  async function downloadResume(resumeId: string) {
    const res = await fetch(`/api/resumes/${resumeId}`);
    const json = await res.json();
    if (!res.ok || !json.url) {
      toast.error(json.error || "Unable to open resume");
      return;
    }
    window.open(json.url, "_blank", "noopener,noreferrer");
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm text-rose-700">
          {detailQuery.error instanceof Error
            ? detailQuery.error.message
            : "Application not found"}
        </p>
        <Link
          href="/applications"
          className="inline-flex text-sm font-medium text-orange-600"
        >
          Back to applications
        </Link>
      </Card>
    );
  }

  const { application: app, followUps, events } = detailQuery.data;
  const externalUrl = safeExternalUrl(app.job_url);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to applications
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
              {app.job_title}
            </h1>
            <StatusBadge status={app.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
              <Building2 className="h-4 w-4 text-zinc-400" />
              {app.company}
            </span>
            {app.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                {app.location}
              </span>
            ) : null}
            {app.applied_date ? (
              <span className="inline-flex items-center gap-1 font-mono text-xs">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                Applied {formatDate(app.applied_date)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Update application status"
            value={app.status}
            onChange={(e) =>
              statusMutation.mutate(e.target.value as ApplicationStatus)
            }
            className="w-40 h-9.5"
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          {externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-sm font-medium text-zinc-700 hover:bg-stone-50"
            >
              Posting
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}

          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="softDanger" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Job Description */}
          <Card>
            <CardHeader>
              <CardTitle>Job Description</CardTitle>
              <CardDescription>
                Platform: {app.platform}
                {app.work_mode ? ` • ${app.work_mode}` : ""}
                {app.salary_range ? ` • ${app.salary_range}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {app.job_description ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                  {app.job_description}
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  No job description saved yet. Edit this application to paste the role details.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Application Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {app.notes ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                  {app.notes}
                </div>
              ) : (
                <p className="text-sm text-zinc-400">No notes recorded yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Activity History */}
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-zinc-400">No events recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start justify-between gap-4 border-b border-stone-100 pb-2.5 last:border-0 last:pb-0"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-orange-400 shrink-0" />
                        <p className="text-sm text-zinc-700">{ev.summary}</p>
                      </div>
                      <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
                        {formatRelativeTime(ev.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Rail: Resume, Recruiter, Follow-ups */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-orange-500" />
                Attached Resume
              </CardTitle>
            </CardHeader>
            <CardContent>
              {app.resume ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {app.resume.title}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {app.resume.role_category} • {app.resume.file_name}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => downloadResume(app.resume!.id)}
                  >
                    Open
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  No resume attached. Edit to link a resume version.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recruiter Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {app.recruiter_name || app.recruiter_email || app.recruiter_phone ? (
                <>
                  {app.recruiter_name ? (
                    <div className="flex items-center gap-2 text-zinc-800">
                      <User className="h-4 w-4 text-zinc-400" />
                      {app.recruiter_name}
                    </div>
                  ) : null}
                  {app.recruiter_email ? (
                    <div className="flex items-center gap-2 text-zinc-600">
                      <Mail className="h-4 w-4 text-zinc-400" />
                      <a
                        href={`mailto:${app.recruiter_email}`}
                        className="hover:text-orange-600"
                      >
                        {app.recruiter_email}
                      </a>
                    </div>
                  ) : null}
                  {app.recruiter_phone ? (
                    <div className="flex items-center gap-2 text-zinc-600">
                      <Phone className="h-4 w-4 text-zinc-400" />
                      {app.recruiter_phone}
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="text-zinc-400">No recruiter details saved.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-orange-500" />
                Follow-Up Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => createFollowUpMutation.mutate(e)}
                className="space-y-2"
              >
                <Input
                  required
                  placeholder="e.g. Send thank-you note"
                  value={followUpTitle}
                  onChange={(e) => setFollowUpTitle(e.target.value)}
                />
                <div className="flex gap-2">
                  <Input
                    type="date"
                    required
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                  />
                  <Button
                    type="submit"
                    size="md"
                    variant="secondary"
                    disabled={createFollowUpMutation.isPending}
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </form>

              {followUps.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  No reminders set for this application.
                </p>
              ) : (
                <div className="space-y-2">
                  {followUps.map((f) => {
                    const overdue = isDateOverdue(f.due_date, f.completed);
                    return (
                      <div
                        key={f.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-stone-200/80 p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            toggleFollowUpMutation.mutate({
                              followUpId: f.id,
                              completed: !f.completed,
                            })
                          }
                          className="flex items-start gap-2 text-left cursor-pointer"
                        >
                          {f.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                          )}
                          <div>
                            <p
                              className={cn(
                                "text-xs font-medium",
                                f.completed
                                  ? "line-through text-zinc-400"
                                  : "text-zinc-800"
                              )}
                            >
                              {f.title}
                            </p>
                            <p
                              className={cn(
                                "text-[11px] font-mono",
                                overdue ? "text-rose-600" : "text-zinc-400"
                              )}
                            >
                              {formatDate(f.due_date)}
                              {overdue ? " • Overdue" : ""}
                            </p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ApplicationFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        application={app}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete application"
        description={`Permanently delete "${app.job_title}" at "${app.company}"?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
