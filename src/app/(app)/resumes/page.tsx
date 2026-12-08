"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Download,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { RESUME_CATEGORIES } from "@/lib/constants";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { Resume } from "@/types/database";

type ResumeWithUsage = Resume & { application_count?: number };

export default function ResumesPage() {
  const queryClient = useQueryClient();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<ResumeWithUsage | null>(null);
  const [deleting, setDeleting] = useState<ResumeWithUsage | null>(null);

  const [title, setTitle] = useState("");
  const [roleCategory, setRoleCategory] = useState<string>(
    RESUME_CATEGORIES[0]
  );
  const [isDefault, setIsDefault] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<string>(
    RESUME_CATEGORIES[0]
  );
  const [editDefault, setEditDefault] = useState(false);

  const resumesQuery = useQuery({
    queryKey: ["resumes"],
    queryFn: async () => {
      const res = await fetch("/api/resumes");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load resumes");
      return json as { resumes: ResumeWithUsage[] };
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Please select a PDF, DOC, or DOCX file.");
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title.trim());
      formData.append("role_category", roleCategory);
      formData.append("is_default", String(isDefault));

      const res = await fetch("/api/resumes", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to upload resume");
      return json;
    },
    onSuccess: () => {
      toast.success("Resume uploaded");
      setUploadOpen(false);
      setTitle("");
      setFile(null);
      setIsDefault(false);
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { title?: string; role_category?: string; is_default?: boolean };
    }) => {
      const res = await fetch(`/api/resumes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update resume");
      return json;
    },
    onSuccess: () => {
      toast.success("Resume updated");
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/resumes/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete resume");
      return json;
    },
    onSuccess: () => {
      toast.success("Resume deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  async function handleDownload(id: string) {
    const res = await fetch(`/api/resumes/${id}`);
    const json = await res.json();
    if (!res.ok || !json.url) {
      toast.error(json.error || "Unable to open resume");
      return;
    }
    window.open(json.url, "_blank", "noopener,noreferrer");
  }

  function handleUploadSubmit(e: FormEvent) {
    e.preventDefault();
    uploadMutation.mutate();
  }

  function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    updateMutation.mutate({
      id: editing.id,
      payload: {
        title: editTitle.trim(),
        role_category: editCategory,
        is_default: editDefault,
      },
    });
  }

  const resumes = resumesQuery.data?.resumes ?? [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Resume Versions
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Upload tailored resumes by role or skill category and link them to applications.
          </p>
        </div>
        <Button variant="accent" onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" />
          Upload Resume
        </Button>
      </div>

      {resumesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : resumesQuery.isError ? (
        <Card className="p-8 text-center text-sm text-rose-700">
          {resumesQuery.error instanceof Error
            ? resumesQuery.error.message
            : "Unable to load resumes"}
        </Card>
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resume versions uploaded"
          description="Upload PDF, DOC, or DOCX versions (up to 5 MB) labeled by target role so you always know which resume you sent."
          action={
            <Button variant="accent" onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" />
              Upload first resume
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resumes.map((resume) => (
            <Card
              key={resume.id}
              className={cn(
                "flex flex-col justify-between transition-all duration-150 hover:border-stone-300",
                resume.is_default && "border-orange-300/80 ring-1 ring-orange-200/60"
              )}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-orange-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {resume.is_default ? (
                      <Badge className="border-orange-200 bg-orange-50 text-orange-800">
                        <Star className="h-3 w-3 fill-orange-500 text-orange-500" />
                        Default
                      </Badge>
                    ) : null}
                    <Badge>{resume.role_category}</Badge>
                  </div>
                </div>
                <CardTitle className="mt-3">{resume.title}</CardTitle>
                <CardDescription className="truncate font-mono text-xs">
                  {resume.file_name} • {formatBytes(resume.file_size)}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-zinc-400" />
                    Used in {resume.application_count ?? 0}{" "}
                    {(resume.application_count ?? 0) === 1
                      ? "application"
                      : "applications"}
                  </span>
                  <span className="font-mono">
                    {formatDate(resume.created_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownload(resume.id)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Open
                  </Button>
                  <div className="flex items-center gap-1">
                    {!resume.is_default ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          updateMutation.mutate({
                            id: resume.id,
                            payload: { is_default: true },
                          })
                        }
                      >
                        Set default
                      </Button>
                    ) : null}
                    <button
                      type="button"
                      aria-label="Edit resume"
                      onClick={() => {
                        setEditing(resume);
                        setEditTitle(resume.title);
                        setEditCategory(resume.role_category);
                        setEditDefault(resume.is_default);
                      }}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-stone-100 hover:text-zinc-700 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete resume"
                      onClick={() => setDeleting(resume)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Resume Version"
        description="Accepted formats: PDF, DOC, or DOCX up to 5 MB."
        maxWidth="md"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="resume-title">Version label *</Label>
            <Input
              id="resume-title"
              required
              placeholder="e.g. SWE Intern v3 — Systems Focus"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resume-cat">Role / skill category</Label>
            <Select
              id="resume-cat"
              value={roleCategory}
              onChange={(e) => setRoleCategory(e.target.value)}
            >
              {RESUME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resume-file">Document file *</Label>
            <Input
              id="resume-file"
              type="file"
              required
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-1 file:text-xs file:font-medium file:text-zinc-700 hover:file:bg-stone-200 pt-1.5"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-orange-500"
            />
            Set as default resume for new applications
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={uploadMutation.isPending}
            >
              {uploadMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Upload resume"
              )}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Metadata Dialog */}
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Resume Details"
        maxWidth="sm"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-resume-title">Version label *</Label>
            <Input
              id="edit-resume-title"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-resume-cat">Role / skill category</Label>
            <Select
              id="edit-resume-cat"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
            >
              {RESUME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={editDefault}
              onChange={(e) => setEditDefault(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-orange-500"
            />
            Set as default resume
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
        title="Delete resume version"
        description={`Delete "${deleting?.title}"? Existing applications linked to this resume will remain intact without an attached file.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
