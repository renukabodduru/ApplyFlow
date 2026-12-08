import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export async function DELETE(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please type "DELETE" to confirm account deletion.' },
      { status: 400 }
    );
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
    // 1. Delete user's stored resume files from private storage bucket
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

    // 2. Delete auth user (cascades profiles, applications, events, follow_ups, resumes, tokens)
    const { error: deleteUserError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteUserError) {
      return NextResponse.json(
        { error: deleteUserError.message },
        { status: 500 }
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to delete account data",
      },
      { status: 500 }
    );
  }
}
