import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  badRequest,
  isValidUuid,
  notFound,
  parseJsonBody,
  serverError,
} from "@/lib/api/helpers";
import { formatZodError, resumeUpdateSchema } from "@/lib/validations/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!isValidUuid(id)) return badRequest("Invalid resume ID");

  const { data: resume, error } = await supabase
    .from("resumes")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return serverError(error.message);
  if (!resume) return notFound("Resume not found");

  const { data: signed, error: signError } = await supabase.storage
    .from("resumes")
    .createSignedUrl(resume.file_path, 60);

  if (signError || !signed?.signedUrl) {
    return serverError(signError?.message || "Unable to create download URL");
  }

  return NextResponse.json({ url: signed.signedUrl, resume });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!isValidUuid(id)) return badRequest("Invalid resume ID");

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = resumeUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error));
  }

  if (parsed.data.is_default === true) {
    await supabase
      .from("resumes")
      .update({ is_default: false })
      .eq("user_id", user.id);
  }

  const { data: updated, error } = await supabase
    .from("resumes")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) return serverError(error.message);
  if (!updated) return notFound("Resume not found");

  return NextResponse.json({ resume: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { id } = await context.params;
  if (!isValidUuid(id)) return badRequest("Invalid resume ID");

  const { data: existing, error: fetchError } = await supabase
    .from("resumes")
    .select("id, file_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) return serverError(fetchError.message);
  if (!existing) return notFound("Resume not found");

  await supabase.storage.from("resumes").remove([existing.file_path]);

  const { error: deleteError } = await supabase
    .from("resumes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (deleteError) return serverError(deleteError.message);

  return NextResponse.json({ deleted: true, id });
}
