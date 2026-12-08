import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  badRequest,
  isValidUuid,
  notFound,
  parseJsonBody,
  serverError,
  unwrapRelation,
} from "@/lib/api/helpers";
import {
  applicationUpdateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!isValidUuid(id)) return badRequest("Invalid application ID");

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

  if (appResult.error) return serverError(appResult.error.message);
  if (!appResult.data) return notFound("Application not found");

  return NextResponse.json({
    application: {
      ...appResult.data,
      resume: unwrapRelation(appResult.data.resume),
    },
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
  if (!isValidUuid(id)) return badRequest("Invalid application ID");

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = applicationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error));
  }

  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) return serverError(fetchError.message);
  if (!existing) return notFound("Application not found");

  if (parsed.data.resume_id) {
    const { data: resumeRow, error: resumeErr } = await supabase
      .from("resumes")
      .select("id")
      .eq("id", parsed.data.resume_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (resumeErr || !resumeRow) {
      return badRequest("Selected resume was not found in your account.");
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("applications")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*, resume:resumes(id, title, role_category, file_name)")
    .single();

  if (updateError) return serverError(updateError.message);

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
      resume: unwrapRelation(updated.resume),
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
  if (!isValidUuid(id)) return badRequest("Invalid application ID");

  const { data, error } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return serverError(error.message);
  if (!data) return notFound("Application not found");

  return NextResponse.json({ deleted: true, id: data.id });
}
