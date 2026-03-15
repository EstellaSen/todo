import { NextResponse } from "next/server";
import { addMinutes, formatISO, parseISO } from "date-fns";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";
import { mapTaskRow } from "@/lib/tasks";
import { sendReminderEmail, sendReminderPush } from "@/lib/notifications";
import { deriveTaskStatus } from "@/lib/task-status";
import type { Database } from "@/lib/types";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceRoleSupabaseClient();
  const now = new Date();
  const windowStart = addMinutes(now, -1).toISOString();
  const windowEnd = addMinutes(now, 1).toISOString();

  const { data: tasks, error } = await supabase
    .from("tasks_with_schedule")
    .select("*")
    .neq("status", "completed")
    .gte("remind_at", windowStart)
    .lte("remind_at", windowEnd);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const deliveries: Array<{ taskId: string; channel: string; status: string }> = [];

  for (const taskRow of
    (tasks ?? []) as Array<Database["public"]["Views"]["tasks_with_schedule"]["Row"]>) {
    const task = mapTaskRow(taskRow);
    const nextStatus = deriveTaskStatus(task, now);
    if (nextStatus === "missed") {
      await supabase
        .from("tasks")
        .update({ status: "missed" })
        .eq("id", task.id)
        .neq("status", "completed");
      continue;
    }

    const {
      data: { user },
    } = await supabase.auth.admin.getUserById(task.userId);
    if (!user?.email) {
      continue;
    }

    const scheduledFor = formatISO(parseISO(taskRow.remind_at));
    const { data: existingLogs } = await supabase
      .from("notification_delivery_logs")
      .select("id")
      .eq("task_id", task.id)
      .eq("scheduled_for", scheduledFor)
      .limit(2);

    if ((existingLogs ?? []).length > 0) {
      continue;
    }

    const emailResult = await sendReminderEmail(task, user.email);
    deliveries.push({
      taskId: task.id,
      channel: "email",
      status: emailResult.ok ? "sent" : "failed",
    });

    const pushResult = await sendReminderPush(task, supabase);
    deliveries.push({
      taskId: task.id,
      channel: "push",
      status: pushResult.ok ? "sent" : "failed",
    });

    await supabase.from("notification_delivery_logs").insert(
      deliveries
        .filter((entry) => entry.taskId === task.id)
        .map((entry) => ({
          task_id: entry.taskId,
          channel: entry.channel,
          scheduled_for: scheduledFor,
          sent_at: entry.status === "sent" ? new Date().toISOString() : null,
          status: entry.status,
        })),
    );
  }

  return NextResponse.json({ processed: tasks?.length ?? 0, deliveries });
}
