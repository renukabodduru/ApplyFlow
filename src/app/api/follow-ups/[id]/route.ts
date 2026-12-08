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
  followUpUpdateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!isValidUuid(id)) return badRequest("Invalid follow-up ID");

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = followUpUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error));
  }

  const { data: existing, error: fetchError } = await supabase
    .from("follow_ups")
    .select("*, application:applications(id, company)")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) return serverError(fetchError.message);
  if (!existing) return notFound("Follow-up not found");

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

  if (error) return serverError(error.message);

  if (parsed.data.completed === true && !existing.completed) {
    const appObj = unwrapRelation(existing.application);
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
      application: unwrapRelation(updated.application),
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
  if (!isValidUuid(id)) return badRequest("Invalid follow-up ID");

  const { data, error } = await supabase
    .from("follow_ups")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return serverError(error.message);
  if (!data) return notFound("Follow-up not found");

  return NextResponse.json({ deleted: true, id: data.id });
}
