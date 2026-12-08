import { describe, expect, it } from "vitest";
import {
  applicationCreateSchema,
  extensionApplicationSchema,
  followUpCreateSchema,
  profileUpdateSchema,
} from "../schemas";

describe("Application & Extension Zod Schemas", () => {
  it("accepts a valid application payload", () => {
    const res = applicationCreateSchema.safeParse({
      company: "Stripe",
      job_title: "Software Engineer Intern",
      status: "Applied",
      job_url: "https://stripe.com/jobs/123",
      platform: "LinkedIn",
      work_mode: "Hybrid",
      applied_date: "2026-12-01",
      recruiter_email: "recruiter@stripe.com",
    });

    expect(res.success).toBe(true);
  });

  it("rejects unsafe javascript: URLs", () => {
    const res = applicationCreateSchema.safeParse({
      company: "Acme",
      job_title: "Engineer",
      job_url: "javascript:alert(1)",
    });

    expect(res.success).toBe(false);
  });

  it("rejects unknown statuses", () => {
    const res = applicationCreateSchema.safeParse({
      company: "Acme",
      job_title: "Engineer",
      status: "HiredImmediately",
    });

    expect(res.success).toBe(false);
  });

  it("requires explicit user confirmation for browser extension saves", () => {
    const unconfirmed = extensionApplicationSchema.safeParse({
      company: "Vercel",
      job_title: "Frontend Engineer",
      confirmed_by_user: false,
    });
    expect(unconfirmed.success).toBe(false);

    const confirmed = extensionApplicationSchema.safeParse({
      company: "Vercel",
      job_title: "Frontend Engineer",
      job_url: "https://vercel.com/careers/fe",
      next_follow_up_date: "2026-12-15",
      follow_up_title: "Follow up on submission",
      confirmed_by_user: true,
    });
    expect(confirmed.success).toBe(true);
  });

  it("validates follow-up UUID and YYYY-MM-DD date", () => {
    const bad = followUpCreateSchema.safeParse({
      application_id: "not-a-uuid",
      title: "Check in",
      due_date: "12/01/2026",
    });
    expect(bad.success).toBe(false);

    const good = followUpCreateSchema.safeParse({
      application_id: "550e8400-e29b-41d4-a716-446655440000",
      title: "Send thank-you email",
      due_date: "2026-12-10",
    });
    expect(good.success).toBe(true);
  });

  it("validates profile career stages", () => {
    const res = profileUpdateSchema.safeParse({
      full_name: "Renuka",
      target_role: "Full-Stack Engineer",
      experience_level: "Fresh Graduate",
    });
    expect(res.success).toBe(true);
  });
});
