import { NextResponse } from "next/server";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase/server";
import { createTaskSchema } from "@/lib/validations";
import { listTasksForDate, mapTaskRow, normalizeTaskPayload } from "@/lib/tasks";
import type { Database } from "@/lib/types";

export async function GET(request: Request) {
  const supabase = await createRouteHandlerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  if (!date) {
    return NextResponse.json({ error: "Date is required" }, { status: 400 });
  }

  const data = await listTasksForDate(supabase, user.id, date);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createRouteHandlerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json();
  const parsed = createTaskSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const payload: Database["public"]["Tables"]["tasks"]["Insert"] = {
    user_id: user.id,
    title: parsed.data.title,
    ...normalizeTaskPayload(parsed.data),
  };
  const { data, error } = await supabase
    .from("tasks")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { task: mapTaskRow(data as Database["public"]["Tables"]["tasks"]["Row"]) },
    { status: 201 },
  );
}
