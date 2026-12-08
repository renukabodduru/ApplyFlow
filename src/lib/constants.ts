import type { ApplicationStatus } from "@/types/database";

export interface StatusStyle {
  label: ApplicationStatus;
  bg: string;
  text: string;
  border: string;
  dot: string;
  columnTint: string;
  chartColor: string;
}

export const STATUS_META: Record<ApplicationStatus, StatusStyle> = {
  Saved: {
    label: "Saved",
    bg: "bg-stone-100",
    text: "text-stone-700",
    border: "border-stone-200",
    dot: "bg-stone-400",
    columnTint: "bg-stone-50/80",
    chartColor: "#A8A29E",
  },
  Applied: {
    label: "Applied",
    bg: "bg-sky-50",
    text: "text-sky-800",
    border: "border-sky-200/80",
    dot: "bg-sky-500",
    columnTint: "bg-sky-50/40",
    chartColor: "#38BDF8",
  },
  "Under Review": {
    label: "Under Review",
    bg: "bg-violet-50",
    text: "text-violet-800",
    border: "border-violet-200/80",
    dot: "bg-violet-500",
    columnTint: "bg-violet-50/40",
    chartColor: "#A78BFA",
  },
  Assessment: {
    label: "Assessment",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200/80",
    dot: "bg-amber-500",
    columnTint: "bg-amber-50/40",
    chartColor: "#FBBF24",
  },
  Interview: {
    label: "Interview",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-200",
    dot: "bg-orange-500",
    columnTint: "bg-orange-50/50",
    chartColor: "#F97316",
  },
  Offer: {
    label: "Offer",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200/80",
    dot: "bg-emerald-500",
    columnTint: "bg-emerald-50/40",
    chartColor: "#34D399",
  },
  Rejected: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200/80",
    dot: "bg-rose-400",
    columnTint: "bg-rose-50/30",
    chartColor: "#FB7185",
  },
  Withdrawn: {
    label: "Withdrawn",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    border: "border-zinc-200",
    dot: "bg-zinc-400",
    columnTint: "bg-zinc-50/60",
    chartColor: "#9CA3AF",
  },
};

export const IN_PROGRESS_STATUSES: ApplicationStatus[] = [
  "Applied",
  "Under Review",
  "Assessment",
  "Interview",
];

export const JOB_PLATFORMS = [
  "LinkedIn",
  "Unstop",
  "Internshala",
  "Indeed",
  "Wellfound",
  "Handshake",
  "Glassdoor",
  "Company Website",
  "Referral",
  "Other",
] as const;

export const RESUME_CATEGORIES = [
  "Software Engineering",
  "Frontend / UI",
  "Backend / Systems",
  "Data & AI",
  "Product Management",
  "Design & UX",
  "Finance & Consulting",
  "General",
] as const;

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
