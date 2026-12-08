import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import { validateResumeFile } from "@/lib/validations/file-security";
import {
  formatZodError,
  resumeMetadataSchema,
} from "@/lib/validations/schemas";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const [resumesResult, appsResult] = await Promise.all([
    supabase
      .from("resumes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("applications")
      .select("resume_id")
      .eq("user_id", user.id)
      .not("resume_id", "is", null),
  ]);

  if (resumesResult.error) {
    return NextResponse.json(
      { error: resumesResult.error.message },
      { status: 500 }
    );
  }

  const usageMap = new Map<string, number>();
  for (const row of appsResult.data ?? []) {
    if (row.resume_id) {
      usageMap.set(row.resume_id, (usageMap.get(row.resume_id) ?? 0) + 1);
    }
  }

  const resumes = (resumesResult.data ?? []).map((r) => ({
    ...r,
    application_count: usageMap.get(r.id) ?? 0,
  }));

  return NextResponse.json({ resumes });
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please select a resume file to upload." },
      { status: 400 }
    );
  }

  const metaParsed = resumeMetadataSchema.safeParse({
    title: formData.get("title"),
    role_category: formData.get("role_category") || "General",
    is_default: formData.get("is_default") === "true",
  });

  if (!metaParsed.success) {
    return NextResponse.json(
      { error: formatZodError(metaParsed.error) },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const headerBytes = new Uint8Array(buffer.subarray(0, 8));
  const fileCheck = validateResumeFile(
    file.name,
    file.type,
    file.size,
    headerBytes
  );

  if (!fileCheck.valid || !fileCheck.safeFileName) {
    return NextResponse.json(
      { error: fileCheck.error || "Invalid resume file" },
      { status: 400 }
    );
  }

  const storagePath = `${user.id}/${crypto.randomUUID()}-${fileCheck.safeFileName}`;

  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  if (metaParsed.data.is_default) {
    await supabase
      .from("resumes")
      .update({ is_default: false })
      .eq("user_id", user.id);
  }

  const { data: created, error: insertError } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      title: metaParsed.data.title,
      role_category: metaParsed.data.role_category,
      is_default: metaParsed.data.is_default,
      file_name: fileCheck.safeFileName,
      file_path: storagePath,
      file_size: file.size,
      mime_type: file.type || "application/pdf",
    })
    .select("*")
    .single();

  if (insertError) {
    await supabase.storage.from("resumes").remove([storagePath]);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json(
    { resume: { ...created, application_count: 0 } },
    { status: 201 }
  );
}
