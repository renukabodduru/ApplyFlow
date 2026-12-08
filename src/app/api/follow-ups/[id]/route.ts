import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  followUpUpdateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid follow-up ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = followUpUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("follow_ups")
    .select("*, application:applications(id, company)")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Follow-up not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (typeof parsed.data.completed === "boolean") {
    updateData.completed_at = parsed.data.completed
      ? new Date().toISOString()
      : null;
  }

  const { data: updated, error } = await supabase
    .from("follow_ups")
    .update(updateData)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*, application:applications(id, company, job_title, status)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (parsed.data.completed === true && !existing.completed) {
    const appObj = Array.isArray(existing.application)
      ? existing.application[0]
      : existing.application;
    await supabase.from("application_events").insert({
      user_id: user.id,
      application_id: existing.application_id,
      event_type: "follow_up_completed",
      summary: `Completed follow-up "${updated.title}"${
        appObj?.company ? ` for ${appObj.company}` : ""
      }`,
    });
  }

  return NextResponse.json({
    followUp: {
      ...updated,
      application: Array.isArray(updated.application)
        ? updated.application[0] ?? null
        : updated.application ?? null,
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
    return NextResponse.json({ error: "Invalid follow-up ID" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("follow_ups")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Follow-up not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: data.id });
}
