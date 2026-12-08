import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import {
  badRequest,
  notFound,
  parseJsonBody,
  serverError,
  unwrapRelation,
} from "@/lib/api/helpers";
import {
  followUpCreateSchema,
  formatZodError,
} from "@/lib/validations/schemas";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data, error } = await supabase
    .from("follow_ups")
    .select("*, application:applications(id, company, job_title, status)")
    .eq("user_id", user.id)
    .order("completed", { ascending: true })
    .order("due_date", { ascending: true });

  if (error) return serverError(error.message);

  const followUps = (data ?? []).map((row) => ({
    ...row,
    application: unwrapRelation(row.application),
  }));

  return NextResponse.json({ followUps });
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const { data: body, errorResponse: jsonError } = await parseJsonBody(request);
  if (jsonError) return jsonError;

  const parsed = followUpCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error));
  }

  const { application_id, title, due_date, notes } = parsed.data;

  const { data: appRow, error: appErr } = await supabase
    .from("applications")
    .select("id, company, job_title, next_follow_up_date")
    .eq("id", application_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (appErr || !appRow) {
    return notFound("Application not found in your account.");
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

  if (error) return serverError(error.message);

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
        application: unwrapRelation(created.application),
      },
    },
    { status: 201 }
  );
}
