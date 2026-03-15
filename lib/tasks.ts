import { isAfter, parseISO } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deriveTaskStatus } from "@/lib/task-status";
import type { Database, Task } from "@/lib/types";

type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];

export function mapTaskRow(row: TaskRow): Task {
  return {
    completedAt: row.completed_at,
    createdAt: row.created_at,
    date: row.date,
    endTime: row.end_time,
    id: row.id,
    notes: row.notes ?? "",
    reminderMinutesBefore: row.reminder_minutes_before,
    startTime: row.start_time,
    status: row.status,
    title: row.title,
    updatedAt: row.updated_at,
    userId: row.user_id,
  };
}

export function normalizeTaskPayload(
  input: Partial<{
    date: string | null;
    endTime: string | null;
    notes: string;
    reminderMinutesBefore: number;
    startTime: string | null;
    title: string;
  }>,
) {
  return {
    ...(input.date !== undefined ? { date: input.date || null } : {}),
    ...(input.endTime !== undefined ? { end_time: input.endTime || null } : {}),
    ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
    ...(input.reminderMinutesBefore !== undefined
      ? { reminder_minutes_before: input.reminderMinutesBefore }
      : {}),
    ...(input.startTime !== undefined
      ? { start_time: input.startTime || null }
      : {}),
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
  };
}

export async function listTasksForDate(
  supabase: SupabaseClient<Database>,
  userId: string,
  date: string,
) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: true, nullsFirst: true })
    .order("start_time", { ascending: true, nullsFirst: true })
    .limit(200);

  if (error) {
    throw new Error(error.message);
  }

  const mapped = ((data ?? []) as TaskRow[]).map(mapTaskRow).map((task) => ({
    ...task,
    status: deriveTaskStatus(task),
  }));

  return {
    sidebarTasks: mapped.filter((task) => {
      if (!task.date) {
        return true;
      }

      if (isAfter(parseISO(task.date), parseISO(date))) {
        return true;
      }

      return task.date === date && (!task.startTime || !task.endTime);
    }),
    tasks: mapped.filter((task) => task.date === date),
  };
}
