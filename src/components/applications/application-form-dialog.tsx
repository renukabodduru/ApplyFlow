"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { JOB_PLATFORMS } from "@/lib/constants";
import { getTodayISODate } from "@/lib/utils";
import {
  APPLICATION_STATUSES,
  WORK_MODES,
  type Application,
  type ApplicationStatus,
  type Resume,
  type WorkMode,
} from "@/types/database";

interface ApplicationFormDialogProps {
  open: boolean;
  onClose: () => void;
  application?: Application | null;
  defaultStatus?: ApplicationStatus;
}

function ApplicationFormInner({
  onClose,
  application,
  defaultStatus,
  resumes,
}: {
  onClose: () => void;
  application?: Application | null;
  defaultStatus: ApplicationStatus;
  resumes: Resume[];
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(application);
  const defaultResumeId = resumes.find((r) => r.is_default)?.id ?? "";

  const [company, setCompany] = useState(application?.company ?? "");
  const [jobTitle, setJobTitle] = useState(application?.job_title ?? "");
  const [status, setStatus] = useState<ApplicationStatus>(
    application?.status ?? defaultStatus
  );
  const [platform, setPlatform] = useState<string>(
    application?.platform || "LinkedIn"
  );
  const [workMode, setWorkMode] = useState<string>(
    application?.work_mode ?? ""
  );
  const [location, setLocation] = useState(application?.location ?? "");
  const [salaryRange, setSalaryRange] = useState(
    application?.salary_range ?? ""
  );
  const [jobUrl, setJobUrl] = useState(application?.job_url ?? "");
  const [appliedDate, setAppliedDate] = useState(
    application
      ? application.applied_date ?? ""
      : defaultStatus === "Saved"
      ? ""
      : getTodayISODate()
  );
  const [nextFollowUpDate, setNextFollowUpDate] = useState(
    application?.next_follow_up_date ?? ""
  );
  const [resumeId, setResumeId] = useState(
    application ? application.resume_id ?? "" : defaultResumeId
  );
  const [recruiterName, setRecruiterName] = useState(
    application?.recruiter_name ?? ""
  );
  const [recruiterEmail, setRecruiterEmail] = useState(
    application?.recruiter_email ?? ""
  );
  const [recruiterPhone, setRecruiterPhone] = useState(
    application?.recruiter_phone ?? ""
  );
  const [jobDescription, setJobDescription] = useState(
    application?.job_description ?? ""
  );
  const [notes, setNotes] = useState(application?.notes ?? "");

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        company,
        job_title: jobTitle,
        status,
        platform,
        work_mode: (workMode as WorkMode) || null,
        location: location || null,
        salary_range: salaryRange || null,
        job_url: jobUrl || null,
        applied_date: appliedDate || null,
        next_follow_up_date: nextFollowUpDate || null,
        resume_id: resumeId || null,
        recruiter_name: recruiterName || null,
        recruiter_email: recruiterEmail || null,
        recruiter_phone: recruiterPhone || null,
        job_description: jobDescription || null,
        notes: notes || null,
      };

      const url = isEdit
        ? `/api/applications/${application!.id}`
        : "/api/applications";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save application");
      return json;
    },
    onSuccess: () => {
      toast.success(isEdit ? "Application updated" : "Application added");
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["follow-ups"] });
      if (application?.id) {
        queryClient.invalidateQueries({
          queryKey: ["application", application.id],
        });
      }
      onClose();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="app-company">Company *</Label>
          <Input
            id="app-company"
            required
            placeholder="e.g. Stripe"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-title">Job title *</Label>
          <Input
            id="app-title"
            required
            placeholder="e.g. Software Engineer Intern"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="app-status">Status</Label>
          <Select
            id="app-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-platform">Platform</Label>
          <Select
            id="app-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            {JOB_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-work-mode">Work mode</Label>
          <Select
            id="app-work-mode"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
          >
            <option value="">Not specified</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="app-applied-date">Applied date</Label>
          <Input
            id="app-applied-date"
            type="date"
            value={appliedDate}
            onChange={(e) => setAppliedDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-followup-date">Next follow-up date</Label>
          <Input
            id="app-followup-date"
            type="date"
            value={nextFollowUpDate}
            onChange={(e) => setNextFollowUpDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-resume">Resume version</Label>
          <Select
            id="app-resume"
            value={resumeId}
            onChange={(e) => setResumeId(e.target.value)}
          >
            <option value="">None attached</option>
            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.title} ({resume.role_category})
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="app-url">Job posting URL</Label>
          <Input
            id="app-url"
            type="url"
            placeholder="https://jobs.company.com/role/123"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-location">Location</Label>
          <Input
            id="app-location"
            placeholder="San Francisco, CA"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="recruiter-name">Recruiter name</Label>
          <Input
            id="recruiter-name"
            placeholder="Jordan Lee"
            value={recruiterName}
            onChange={(e) => setRecruiterName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="recruiter-email">Recruiter email</Label>
          <Input
            id="recruiter-email"
            type="email"
            placeholder="jordan@company.com"
            value={recruiterEmail}
            onChange={(e) => setRecruiterEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="app-salary">Compensation / Salary</Label>
          <Input
            id="app-salary"
            placeholder="$120k–$140k or $50/hr"
            value={salaryRange}
            onChange={(e) => setSalaryRange(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="recruiter-phone">Recruiter phone (optional)</Label>
        <Input
          id="recruiter-phone"
          placeholder="+1 (555) 010-2020"
          value={recruiterPhone}
          onChange={(e) => setRecruiterPhone(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-jd">Job description</Label>
        <Textarea
          id="app-jd"
          rows={4}
          placeholder="Paste role requirements, tech stack, and responsibilities..."
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-notes">Notes</Label>
        <Textarea
          id="app-notes"
          rows={3}
          placeholder="Referral details, prep notes, interview impressions..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-stone-100 pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : isEdit ? (
            "Save changes"
          ) : (
            "Add application"
          )}
        </Button>
      </div>
    </form>
  );
}

export function ApplicationFormDialog({
  open,
  onClose,
  application,
  defaultStatus = "Applied",
}: ApplicationFormDialogProps) {
  const isEdit = Boolean(application);

  const resumesQuery = useQuery({
    queryKey: ["resumes"],
    enabled: open,
    queryFn: async () => {
      const res = await fetch("/api/resumes");
      if (!res.ok) return { resumes: [] as Resume[] };
      return res.json() as Promise<{ resumes: Resume[] }>;
    },
  });

  const resumes = resumesQuery.data?.resumes ?? [];
  const formKey = `${application?.id ?? "new"}-${defaultStatus}-${resumes.length}`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Application" : "Add Job Application"}
      description="Store role details, recruiter contacts, resume version, and notes."
      maxWidth="2xl"
    >
      {open ? (
        <ApplicationFormInner
          key={formKey}
          onClose={onClose}
          application={application}
          defaultStatus={defaultStatus}
          resumes={resumes}
        />
      ) : null}
    </Dialog>
  );
}
