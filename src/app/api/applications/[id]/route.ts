import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  applicationUpdateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
  }

  const [appResult, followUpsResult, eventsResult] = await Promise.all([
    supabase
      .from("applications")
      .select("*, resume:resumes(id, title, role_category, file_name)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("follow_ups")
      .select("*")
      .eq("application_id", id)
      .eq("user_id", user.id)
      .order("completed", { ascending: true })
      .order("due_date", { ascending: true }),
    supabase
      .from("application_events")
      .select("*")
      .eq("application_id", id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (appResult.error) {
    return NextResponse.json({ error: appResult.error.message }, { status: 500 });
  }
  if (!appResult.data) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const application = {
    ...appResult.data,
    resume: Array.isArray(appResult.data.resume)
      ? appResult.data.resume[0] ?? null
      : appResult.data.resume ?? null,
  };

  return NextResponse.json({
    application,
    followUps: followUpsResult.data ?? [],
    events: eventsResult.data ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = applicationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  if (parsed.data.resume_id) {
    const { data: resumeRow, error: resumeErr } = await supabase
      .from("resumes")
      .select("id")
      .eq("id", parsed.data.resume_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (resumeErr || !resumeRow) {
      return NextResponse.json(
        { error: "Selected resume was not found in your account." },
        { status: 400 }
      );
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("applications")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*, resume:resumes(id, title, role_category, file_name)")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (parsed.data.status && parsed.data.status !== existing.status) {
    await supabase.from("application_events").insert({
      user_id: user.id,
      application_id: updated.id,
      event_type: "status_changed",
      from_status: existing.status,
      to_status: updated.status,
      summary: `Moved ${updated.company} (${updated.job_title}) from ${existing.status} to ${updated.status}`,
    });
  } else {
    await supabase.from("application_events").insert({
      user_id: user.id,
      application_id: updated.id,
      event_type: "updated",
      summary: `Updated details for ${updated.job_title} at ${updated.company}`,
    });
  }

  return NextResponse.json({
    application: {
      ...updated,
      resume: Array.isArray(updated.resume)
        ? updated.resume[0] ?? null
        : updated.resume ?? null,
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: data.id });
}
