import { NextResponse } from "next/server";
import { hashExtensionToken } from "@/app/api/tokens/route";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import {
  extensionApplicationSchema,
  formatZodError,
} from "@/lib/validations/schemas";

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const isAllowedExtensionOrigin =
    origin.startsWith("chrome-extension://") ||
    origin.startsWith("moz-extension://") ||
    origin === "http://localhost:3000" ||
    origin === "http://127.0.0.1:3000";

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };

  if (isAllowedExtensionOrigin) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

async function authenticateExtensionToken(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return {
      errorResponse: NextResponse.json(
        { error: "Extension API requires server Supabase configuration." },
        { status: 503, headers: getCorsHeaders(request) }
      ),
      tokenRow: null,
      admin: null,
    };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const match = authHeader.match(/^Bearer\s+(af_ext_[a-f0-9]+)$/i);
  if (!match) {
    return {
      errorResponse: NextResponse.json(
        { error: "Missing or invalid ApplyFlow extension Bearer token." },
        { status: 401, headers: getCorsHeaders(request) }
      ),
      tokenRow: null,
      admin: null,
    };
  }

  const rawToken = match[1];
  const tokenHash = hashExtensionToken(rawToken);
  const admin = createAdminClient();

  const { data: tokenRow, error: tokenError } = await admin
    .from("integration_tokens")
    .select("id, user_id, name, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (tokenError || !tokenRow || tokenRow.revoked_at) {
    return {
      errorResponse: NextResponse.json(
        { error: "Extension token is invalid or revoked." },
        { status: 401, headers: getCorsHeaders(request) }
      ),
      tokenRow: null,
      admin: null,
    };
  }

  return { errorResponse: null, tokenRow, admin };
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}

/**
 * Verifies the user's extension token without creating an application.
 */
export async function GET(request: Request) {
  const { errorResponse, tokenRow } = await authenticateExtensionToken(request);
  if (errorResponse || !tokenRow) return errorResponse!;

  return NextResponse.json(
    {
      connected: true,
      tokenName: tokenRow.name,
    },
    { headers: getCorsHeaders(request) }
  );
}

/**
 * Browser Extension ingestion endpoint.
 * Authenticates via Bearer token (`af_ext_...`) created in Settings.
 * Requires `confirmed_by_user: true` so uncertain extractions are always
 * confirmed by the user before persisting.
 */
export async function POST(request: Request) {
  const corsHeaders = getCorsHeaders(request);
  const { errorResponse, tokenRow, admin } =
    await authenticateExtensionToken(request);
  if (errorResponse || !tokenRow || !admin) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: corsHeaders }
    );
  }

  const parsed = extensionApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400, headers: corsHeaders }
    );
  }

  const {
    company,
    job_title,
    job_url,
    job_description,
    platform,
    location,
    status,
    applied_date,
    next_follow_up_date,
    follow_up_title,
    notes,
  } = parsed.data;

  const { data: created, error: insertError } = await admin
    .from("applications")
    .insert({
      company,
      job_title,
      job_url,
      job_description,
      platform,
      location,
      status,
      next_follow_up_date,
      notes,
      user_id: tokenRow.user_id,
      source: "extension",
      applied_date:
        applied_date ??
        (status === "Applied"
          ? new Date().toISOString().slice(0, 10)
          : null),
    })
    .select("id, company, job_title, status, job_url, next_follow_up_date, source, created_at")
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: insertError.message },
      { status: 500, headers: corsHeaders }
    );
  }

  const sideEffects: Array<PromiseLike<unknown>> = [
    admin
      .from("integration_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", tokenRow.id),
    admin.from("application_events").insert({
      user_id: tokenRow.user_id,
      application_id: created.id,
      event_type: "created",
      to_status: created.status,
      summary: `Captured ${created.job_title} at ${created.company} via extension`,
    }),
  ];

  if (next_follow_up_date) {
    const reminderTitle =
      follow_up_title ||
      (status === "Saved"
        ? `Submit application to ${company}`
        : `Follow up with ${company}`);

    sideEffects.push(
      admin.from("follow_ups").insert({
        user_id: tokenRow.user_id,
        application_id: created.id,
        title: reminderTitle,
        due_date: next_follow_up_date,
      }),
      admin.from("application_events").insert({
        user_id: tokenRow.user_id,
        application_id: created.id,
        event_type: "follow_up_created",
        summary: `Scheduled reminder "${reminderTitle}" (${next_follow_up_date})`,
      })
    );
  }

  await Promise.all(sideEffects);

  return NextResponse.json(
    { application: created },
    { status: 201, headers: corsHeaders }
  );
}
