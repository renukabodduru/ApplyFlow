import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import { createTokenSchema, formatZodError } from "@/lib/validations/schemas";

export function hashExtensionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data, error } = await supabase
    .from("integration_tokens")
    .select("id, user_id, name, token_prefix, last_used_at, revoked_at, created_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tokens: data ?? [] });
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

  const parsed = createTokenSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const rawSecret = crypto.randomBytes(24).toString("hex");
  const rawToken = `af_ext_${rawSecret}`;
  const tokenHash = hashExtensionToken(rawToken);
  const tokenPrefix = rawToken.slice(0, 14);

  const { data, error } = await supabase
    .from("integration_tokens")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      token_hash: tokenHash,
      token_prefix: tokenPrefix,
    })
    .select("id, user_id, name, token_prefix, last_used_at, revoked_at, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ token: data, rawToken }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Token id is required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("integration_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ revoked: true });
}
