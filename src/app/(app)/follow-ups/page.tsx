"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  cn,
  formatDate,
  getTodayISODate,
  isDateOverdue,
  isDateToday,
} from "@/lib/utils";
import type { Application, FollowUp } from "@/types/database";

export default function FollowUpsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<FollowUp | null>(null);

  const [applicationId, setApplicationId] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(getTodayISODate());
  const [notes, setNotes] = useState("");

  const followUpsQuery = useQuery({
    queryKey: ["follow-ups"],
    queryFn: async () => {
      const res = await fetch("/api/follow-ups");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load follow-ups");
      return json as { followUps: FollowUp[] };
    },
  });

  const appsQuery = useQuery({
    queryKey: ["applications", "select"],
    queryFn: async () => {
      const res = await fetch("/api/applications");
      const json = await res.json();
      if (!res.ok) return { applications: [] as Application[] };
      return json as { applications: Application[] };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: applicationId,
          title,
          due_date: dueDate,
          notes: notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create follow-up");
      return json;
    },
    onSuccess: () => {
      toast.success("Follow-up reminder created");
      setCreateOpen(false);
      setTitle("");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: string;
      completed: boolean;
    }) => {
      const res = await fetch(`/api/follow-ups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update follow-up");
      return json;
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.completed ? "Marked as completed" : "Reopened follow-up"
      );
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/follow-ups/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete follow-up");
      return json;
    },
    onSuccess: () => {
      toast.success("Follow-up deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const items = followUpsQuery.data?.followUps ?? [];
  const overdue = items.filter((f) => isDateOverdue(f.due_date, f.completed));
  const upcoming = items.filter(
    (f) => !f.completed && !isDateOverdue(f.due_date, f.completed)
  );
  const completed = items.filter((f) => f.completed);
  const applications = appsQuery.data?.applications ?? [];

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMutation.mutate();
  }

  function renderSection(
    heading: string,
    description: string,
    list: FollowUp[],
    accent: "rose" | "orange" | "emerald"
  ) {
    if (list.length === 0) return null;

    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {accent === "rose" ? (
                  <AlertCircle className="h-4 w-4 text-rose-500" />
                ) : accent === "orange" ? (
                  <CalendarClock className="h-4 w-4 text-orange-500" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                )}
                {heading}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-mono text-zinc-600">
              {list.length}
            </span>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-stone-100">
          {list.map((item) => {
            const isToday = isDateToday(item.due_date);
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={
                      item.completed ? "Mark incomplete" : "Mark complete"
                    }
                    onClick={() =>
                      toggleMutation.mutate({
                        id: item.id,
                        completed: !item.completed,
                      })
                    }
                    className="mt-0.5 cursor-pointer text-zinc-400 hover:text-orange-600 transition-colors"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div>
                    <p
                      className={cn(
                        "text-sm font-medium",
                        item.completed
                          ? "line-through text-zinc-400"
                          : "text-zinc-900"
                      )}
                    >
                      {item.title}
                    </p>
                    {item.application ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <Link
                          href={`/applications/${item.application.id}`}
                          className="font-medium text-zinc-700 hover:text-orange-600"
                        >
                          {item.application.company} —{" "}
                          {item.application.job_title}
                        </Link>
                        <StatusBadge
                          status={item.application.status}
                          className="text-[11px] px-2 py-0"
                        />
                      </div>
                    ) : null}
                    {item.notes ? (
                      <p className="mt-1 text-xs text-zinc-500">{item.notes}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pl-8 sm:pl-0">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-mono font-medium",
                      accent === "rose"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : isToday && !item.completed
                        ? "bg-orange-50 text-orange-700 border border-orange-200"
                        : "bg-stone-100 text-zinc-600"
                    )}
                  >
                    {isToday && !item.completed
                      ? "Due Today"
                      : formatDate(item.due_date)}
                  </span>

                  <button
                    type="button"
                    aria-label="Delete reminder"
                    onClick={() => setDeleting(item)}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Follow-Up Management
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Track overdue check-ins, upcoming recruiter messages, and completed reminders.
          </p>
        </div>
        <Button
          variant="accent"
          onClick={() => {
            setApplicationId(applications[0]?.id ?? "");
            setDueDate(getTodayISODate());
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Schedule Follow-Up
        </Button>
      </div>

      {followUpsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : followUpsQuery.isError ? (
        <Card className="p-8 text-center text-sm text-rose-700">
          {followUpsQuery.error instanceof Error
            ? followUpsQuery.error.message
            : "Unable to load follow-ups"}
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No follow-up reminders yet"
          description="Create reminders for thank-you emails, recruiter check-ins, or application status nudges."
          action={
            applications.length > 0 ? (
              <Button
                variant="accent"
                onClick={() => {
                  setApplicationId(applications[0]?.id ?? "");
                  setCreateOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create your first reminder
              </Button>
            ) : (
              <Link
                href="/applications?new=1"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-medium text-white hover:bg-orange-600"
              >
                Add an application first
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {renderSection(
            "Overdue Follow-Ups",
            "Past their scheduled date — prioritize these check-ins first",
            overdue,
            "rose"
          )}
          {renderSection(
            "Upcoming Deadlines",
            "Scheduled follow-ups due today or soon",
            upcoming,
            "orange"
          )}
          {renderSection(
            "Completed",
            "Follow-ups you have already finished",
            completed,
            "emerald"
          )}
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Follow-Up Reminder"
        description="Link a follow-up reminder to any application in your pipeline."
        maxWidth="md"
      >
        {applications.length === 0 ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-zinc-600">
              Add at least one job application before scheduling a follow-up reminder.
            </p>
            <Link
              href="/applications?new=1"
              className="inline-flex h-9.5 items-center rounded-xl bg-orange-500 px-4 text-sm font-medium text-white"
            >
              Add application
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fu-app">Application *</Label>
              <Select
                id="fu-app"
                required
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
              >
                <option value="" disabled>
                  Select an application
                </option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.company} — {a.job_title}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fu-title">Reminder title *</Label>
              <Input
                id="fu-title"
                required
                placeholder="e.g. Check in with recruiter after technical screen"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fu-date">Due date *</Label>
              <Input
                id="fu-date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fu-notes">Notes (optional)</Label>
              <Textarea
                id="fu-notes"
                rows={3}
                placeholder="Draft talking points or links to mention..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Saving..." : "Save reminder"}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
        title="Delete follow-up reminder"
        description={`Delete "${deleting?.title}"?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
