"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  Calendar,
  GripVertical,
  Kanban as KanbanIcon,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { ApplicationFormDialog } from "@/components/applications/application-form-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { invalidatePipelineQueries } from "@/lib/api/client-helpers";
import { STATUS_META } from "@/lib/constants";
import { cn, formatShortDate, isDateOverdue } from "@/lib/utils";
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
} from "@/types/database";

function KanbanCardContent({
  app,
  isDragging = false,
  onMoveStage,
}: {
  app: Application;
  isDragging?: boolean;
  onMoveStage?: (id: string, status: ApplicationStatus) => void;
}) {
  const followUpOverdue = app.next_follow_up_date
    ? isDateOverdue(app.next_follow_up_date, false)
    : false;

  return (
    <div
      className={cn(
        "rounded-xl border border-stone-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-all duration-150",
        isDragging
          ? "shadow-lg ring-2 ring-orange-400/50 rotate-[1deg]"
          : "hover:border-stone-300 hover:shadow-xs"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-zinc-900">
            {app.company}
          </p>
          <Link
            href={`/applications/${app.id}`}
            className="mt-0.5 block line-clamp-2 text-sm font-medium text-zinc-700 hover:text-orange-600 transition-colors"
          >
            {app.job_title}
          </Link>
        </div>
        <GripVertical
          className="h-4 w-4 shrink-0 text-zinc-300"
          aria-hidden="true"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={app.status} className="text-[11px] px-2 py-0" />
        {app.applied_date ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            {formatShortDate(app.applied_date)}
          </span>
        ) : null}
      </div>

      {onMoveStage && !isDragging ? (
        <div
          className="mt-2.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <select
            aria-label={`Move ${app.company} ${app.job_title} to stage`}
            value={app.status}
            onChange={(e) =>
              onMoveStage(app.id, e.target.value as ApplicationStatus)
            }
            className="h-7 w-full rounded-lg border border-stone-200 bg-[#FAF9F7] px-2 text-[11px] font-medium text-zinc-700 focus-visible:outline-none focus-visible:border-orange-400"
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                Stage: {s}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {app.next_follow_up_date ? (
        <div
          className={cn(
            "mt-2.5 flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-mono",
            followUpOverdue
              ? "bg-rose-50 text-rose-700"
              : "bg-orange-50/70 text-orange-800"
          )}
        >
          <BellRing className="h-3 w-3 shrink-0" aria-hidden="true" />
          Follow-up: {formatShortDate(app.next_follow_up_date)}
        </div>
      ) : null}
    </div>
  );
}

function DraggableKanbanCard({
  app,
  onMoveStage,
}: {
  app: Application;
  onMoveStage: (id: string, status: ApplicationStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: app.id,
      data: { status: app.status },
    });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "touch-none cursor-grab active:cursor-grabbing",
        isDragging && "opacity-35"
      )}
    >
      <KanbanCardContent app={app} onMoveStage={onMoveStage} />
    </div>
  );
}

function KanbanColumn({
  status,
  apps,
  onQuickAdd,
  onMoveStage,
}: {
  status: ApplicationStatus;
  apps: Application[];
  onQuickAdd: (status: ApplicationStatus) => void;
  onMoveStage: (id: string, status: ApplicationStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });
  const meta = STATUS_META[status];

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex h-[calc(100vh-240px)] min-h-[420px] w-72 shrink-0 flex-col rounded-2xl border p-3 transition-colors",
        meta.columnTint,
        isOver
          ? "border-orange-400 ring-2 ring-orange-400/20"
          : "border-stone-200/80"
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-mono text-zinc-500 border border-stone-200/70">
            {apps.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onQuickAdd(status)}
          aria-label={`Add application to ${status}`}
          className="rounded-lg p-1 text-zinc-400 hover:bg-white hover:text-zinc-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5 thin-scrollbar">
        {apps.length === 0 ? (
          <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-stone-200/90 text-xs text-zinc-400">
            Drop card here
          </div>
        ) : (
          apps.map((app) => (
            <DraggableKanbanCard
              key={app.id}
              app={app}
              onMoveStage={onMoveStage}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function KanbanBoardPage() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [defaultStage, setDefaultStage] = useState<ApplicationStatus>("Saved");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const applicationsQuery = useQuery({
    queryKey: ["applications", "board"],
    queryFn: async () => {
      const res = await fetch("/api/applications");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load board");
      return json as { applications: Application[] };
    },
  });

  const moveMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: ApplicationStatus;
    }) => {
      const res = await fetch(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to move card");
      return json;
    },
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["applications", "board"] });
      const previous = queryClient.getQueryData<{ applications: Application[] }>([
        "applications",
        "board",
      ]);

      if (previous) {
        queryClient.setQueryData(["applications", "board"], {
          applications: previous.applications.map((app) =>
            app.id === id ? { ...app, status } : app
          ),
        });
      }

      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["applications", "board"], context.previous);
      }
      toast.error(err.message);
    },
    onSuccess: (_data, vars) => {
      toast.success(`Moved to ${vars.status}`);
      invalidatePipelineQueries(queryClient);
    },
  });

  const apps = useMemo(
    () => applicationsQuery.data?.applications ?? [],
    [applicationsQuery.data]
  );

  const grouped = useMemo(() => {
    const map = new Map<ApplicationStatus, Application[]>();
    for (const s of APPLICATION_STATUSES) {
      map.set(s, []);
    }
    for (const app of apps) {
      const list = map.get(app.status) ?? map.get("Saved")!;
      list.push(app);
    }
    return map;
  }, [apps]);

  const activeApp = useMemo(
    () => apps.find((a) => a.id === activeId) ?? null,
    [apps, activeId]
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const appId = String(active.id);
    const targetStatus = String(over.id) as ApplicationStatus;
    if (!(APPLICATION_STATUSES as readonly string[]).includes(targetStatus)) {
      return;
    }

    const dragged = apps.find((a) => a.id === appId);
    if (!dragged || dragged.status === targetStatus) return;

    moveMutation.mutate({ id: appId, status: targetStatus });
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Pipeline Kanban Board
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Drag application cards between stages to update your pipeline in real time.
          </p>
        </div>
        <Button
          variant="accent"
          onClick={() => {
            setDefaultStage("Applied");
            setAddOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Application
        </Button>
      </div>

      {applicationsQuery.isLoading ? (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-96 w-72 shrink-0" />
          ))}
        </div>
      ) : applicationsQuery.isError ? (
        <Card className="p-8 text-center text-sm text-rose-700">
          {applicationsQuery.error instanceof Error
            ? applicationsQuery.error.message
            : "Failed to load Kanban board"}
        </Card>
      ) : apps.length === 0 ? (
        <EmptyState
          icon={KanbanIcon}
          title="Your pipeline board is empty"
          description="Add your first job application and drag cards smoothly across all 8 stages from Saved to Offer."
          action={
            <Button
              variant="accent"
              onClick={() => {
                setDefaultStage("Saved");
                setAddOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add first application
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 thin-scrollbar">
            {APPLICATION_STATUSES.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                apps={grouped.get(status) ?? []}
                onQuickAdd={(s) => {
                  setDefaultStage(s);
                  setAddOpen(true);
                }}
                onMoveStage={(id, targetStatus) => {
                  const current = apps.find((a) => a.id === id);
                  if (!current || current.status === targetStatus) return;
                  moveMutation.mutate({ id, status: targetStatus });
                }}
              />
            ))}
          </div>
          <DragOverlay>
            {activeApp ? <KanbanCardContent app={activeApp} isDragging /> : null}
          </DragOverlay>
        </DndContext>
      )}

      <ApplicationFormDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        defaultStatus={defaultStage}
      />
    </div>
  );
}
