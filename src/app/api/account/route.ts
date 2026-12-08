import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { badRequest, parseJsonBody, serverError } from "@/lib/api/helpers";

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export async function DELETE(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Please type "DELETE" to confirm account deletion.');
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server-side SUPABASE_SERVICE_ROLE_KEY is required to delete auth accounts.",
      },
      { status: 503 }
    );
  }

  try {
    const { data: resumes } = await supabase
      .from("resumes")
      .select("file_path")
      .eq("user_id", user.id);

    const filePaths = (resumes ?? [])
      .map((r) => r.file_path)
      .filter((p): p is string => typeof p === "string" && p.length > 0);

    const admin = createAdminClient();

    if (filePaths.length > 0) {
      await admin.storage.from("resumes").remove(filePaths);
    }

    const { error: deleteUserError } = await admin.auth.admin.deleteUser(
      user.id
    );
    if (deleteUserError) return serverError(deleteUserError.message);

    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return serverError(
      err instanceof Error ? err.message : "Failed to delete account data"
    );
  }
}
