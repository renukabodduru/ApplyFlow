import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  followUpCreateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data, error } = await supabase
    .from("follow_ups")
    .select(
      "*, application:applications(id, company, job_title, status)"
    )
    .eq("user_id", user.id)
    .order("completed", { ascending: true })
    .order("due_date", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const followUps = (data ?? []).map((row) => ({
    ...row,
    application: Array.isArray(row.application)
      ? row.application[0] ?? null
      : row.application ?? null,
  }));

  return NextResponse.json({ followUps });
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

  const parsed = followUpCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { application_id, title, due_date, notes } = parsed.data;

  const { data: appRow, error: appErr } = await supabase
    .from("applications")
    .select("id, company, job_title, next_follow_up_date")
    .eq("id", application_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (appErr || !appRow) {
    return NextResponse.json(
      { error: "Application not found in your account." },
      { status: 404 }
    );
  }

  const { data: created, error } = await supabase
    .from("follow_ups")
    .insert({
      user_id: user.id,
      application_id,
      title,
      due_date,
      notes,
    })
    .select("*, application:applications(id, company, job_title, status)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Sync next_follow_up_date if empty or later than new due_date
  if (
    !appRow.next_follow_up_date ||
    due_date < appRow.next_follow_up_date
  ) {
    await supabase
      .from("applications")
      .update({ next_follow_up_date: due_date })
      .eq("id", application_id)
      .eq("user_id", user.id);
  }

  await supabase.from("application_events").insert({
    user_id: user.id,
    application_id,
    event_type: "follow_up_created",
    summary: `Scheduled follow-up "${title}" for ${appRow.company} (${due_date})`,
  });

  return NextResponse.json(
    {
      followUp: {
        ...created,
        application: Array.isArray(created.application)
          ? created.application[0] ?? null
          : created.application ?? null,
      },
    },
    { status: 201 }
  );
}
