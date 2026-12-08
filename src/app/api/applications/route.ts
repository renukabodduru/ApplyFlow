import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  applicationCreateSchema,
  formatZodError,
} from "@/lib/validations/schemas";
import { APPLICATION_STATUSES, WORK_MODES } from "@/types/database";

export async function GET(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() ?? "";
  const status = searchParams.get("status")?.trim() ?? "";
  const platform = searchParams.get("platform")?.trim() ?? "";
  const workMode = searchParams.get("workMode")?.trim() ?? "";

  let query = supabase
    .from("applications")
    .select(
      "*, resume:resumes(id, title, role_category, file_name)"
    )
    .eq("user_id", user.id)
    .order("position_order", { ascending: true })
    .order("updated_at", { ascending: false });

  if (
    status &&
    (APPLICATION_STATUSES as readonly string[]).includes(status)
  ) {
    query = query.eq("status", status);
  }

  if (platform) {
    query = query.eq("platform", platform);
  }

  if (workMode && (WORK_MODES as readonly string[]).includes(workMode)) {
    query = query.eq("work_mode", workMode);
  }

  if (search) {
    const safeSearch = search.replace(/[%_,()]/g, " ").trim();
    if (safeSearch.length > 0) {
      query = query.or(
        `company.ilike.%${safeSearch}%,job_title.ilike.%${safeSearch}%,location.ilike.%${safeSearch}%,notes.ilike.%${safeSearch}%`
      );
    }
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const applications = (data ?? []).map((row) => ({
    ...row,
    resume: Array.isArray(row.resume) ? row.resume[0] ?? null : row.resume ?? null,
  }));

  return NextResponse.json({ applications });
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = applicationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  // Verify resume ownership if resume_id provided
  if (payload.resume_id) {
    const { data: resumeRow, error: resumeErr } = await supabase
      .from("resumes")
      .select("id")
      .eq("id", payload.resume_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (resumeErr || !resumeRow) {
      return NextResponse.json(
        { error: "Selected resume was not found in your account." },
        { status: 400 }
      );
    }
  }

  const { data: created, error } = await supabase
    .from("applications")
    .insert({
      ...payload,
      user_id: user.id,
      position_order: payload.position_order ?? 0,
    })
    .select("*, resume:resumes(id, title, role_category, file_name)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("application_events").insert({
    user_id: user.id,
    application_id: created.id,
    event_type: "created",
    to_status: created.status,
    summary: `Added ${created.job_title} at ${created.company} (${created.status})`,
  });

  if (created.next_follow_up_date) {
    await supabase.from("follow_ups").insert({
      user_id: user.id,
      application_id: created.id,
      title: `Follow up with ${created.company}`,
      due_date: created.next_follow_up_date,
    });
  }

  return NextResponse.json(
    {
      application: {
        ...created,
        resume: Array.isArray(created.resume)
          ? created.resume[0] ?? null
          : created.resume ?? null,
      },
    },
    { status: 201 }
  );
}
