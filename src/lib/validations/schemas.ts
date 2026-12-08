import { z } from "zod";
import { APPLICATION_STATUSES, WORK_MODES, EXPERIENCE_LEVELS } from "@/types/database";

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Date must be in YYYY-MM-DD format",
  })
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalHttpUrl = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .refine(
    (v) => {
      if (!v || v.length === 0) return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  )
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .optional()
  .nullable()
  .refine(
    (v) => !v || v.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    { message: "Invalid email address" }
  )
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (v) =>
      !v ||
      v.length === 0 ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
    { message: "Invalid identifier format" }
  )
  .transform((v) => (v && v.length > 0 ? v : null));

export const applicationCreateSchema = z.object({
  company: z.string().trim().min(1, "Company name is required").max(160),
  job_title: z.string().trim().min(1, "Job title is required").max(160),
  status: z.enum(APPLICATION_STATUSES).default("Saved"),
  job_url: optionalHttpUrl,
  job_description: optionalTrimmedString(25000),
  platform: z.string().trim().min(1).max(80).default("Company Website"),
  location: optionalTrimmedString(120),
  work_mode: z
    .enum(WORK_MODES)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  salary_range: optionalTrimmedString(100),
  applied_date: optionalDateString,
  next_follow_up_date: optionalDateString,
  recruiter_name: optionalTrimmedString(120),
  recruiter_email: optionalEmail,
  recruiter_phone: optionalTrimmedString(40),
  notes: optionalTrimmedString(10000),
  resume_id: optionalUuid,
  position_order: z.number().int().min(0).max(100000).optional(),
  source: z.enum(["manual", "extension"]).default("manual"),
});

export const applicationUpdateSchema = applicationCreateSchema.partial();

export const followUpCreateSchema = z.object({
  application_id: z
    .string()
    .trim()
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      "Valid application is required"
    ),
  title: z.string().trim().min(1, "Reminder title is required").max(180),
  due_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must be YYYY-MM-DD"),
  notes: optionalTrimmedString(2000),
});

export const followUpUpdateSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  due_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must be YYYY-MM-DD")
    .optional(),
  notes: optionalTrimmedString(2000),
  completed: z.boolean().optional(),
});

export const resumeMetadataSchema = z.object({
  title: z.string().trim().min(1, "Resume label is required").max(120),
  role_category: z.string().trim().min(1).max(80).default("General"),
  is_default: z.boolean().default(false),
});

export const resumeUpdateSchema = resumeMetadataSchema.partial();

export const profileUpdateSchema = z.object({
  full_name: optionalTrimmedString(120),
  target_role: optionalTrimmedString(120),
  experience_level: z
    .enum(EXPERIENCE_LEVELS)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export const extensionApplicationSchema = z.object({
  company: z.string().trim().min(1, "Company name is required").max(160),
  job_title: z.string().trim().min(1, "Job title is required").max(160),
  job_url: optionalHttpUrl,
  job_description: optionalTrimmedString(25000),
  platform: z.string().trim().min(1).max(80).default("Browser Extension"),
  location: optionalTrimmedString(120),
  status: z.enum(["Saved", "Applied"]).default("Saved"),
  applied_date: optionalDateString,
  next_follow_up_date: optionalDateString,
  follow_up_title: optionalTrimmedString(180),
  notes: optionalTrimmedString(4000),
  confirmed_by_user: z.boolean().refine((v) => v === true, {
    message: "User confirmation is required before saving extracted details",
  }),
});

export const createTokenSchema = z.object({
  name: z.string().trim().min(2, "Token name is required").max(80),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) =>
      issue.path.length > 0
        ? `${issue.path.join(".")}: ${issue.message}`
        : issue.message
    )
    .join("; ");
}
