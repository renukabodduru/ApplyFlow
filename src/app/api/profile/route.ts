import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import { badRequest, parseJsonBody, serverError } from "@/lib/api/helpers";
import { formatZodError, profileUpdateSchema } from "@/lib/validations/schemas";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return serverError(error.message);

  if (!data) {
    const { data: created, error: createError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email ?? "",
        full_name:
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null,
      })
      .select("*")
      .single();

    if (createError) return serverError(createError.message);
    return NextResponse.json({ profile: created });
  }

  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error));
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      email: user.email ?? "",
      ...parsed.data,
    })
    .select("*")
    .single();

  if (error) return serverError(error.message);

  if (parsed.data.full_name !== undefined) {
    await supabase.auth.updateUser({
      data: { full_name: parsed.data.full_name ?? "" },
    });
  }

  return NextResponse.json({ profile: data });
}
