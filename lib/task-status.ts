import { isToday, parseISO } from "date-fns";
import type { DisplayTaskStatus, Task } from "@/lib/types";

type TimelineLayout = {
  column: number;
  groupColumns: number;
  task: Task;
};

export function getMinutesFromTimeString(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function getTaskDateTime(task: Task, time: string | null) {
  if (!task.date || !time) {
    return null;
  }

  return new Date(`${task.date}T${time}:00`);
}

export function deriveTaskStatus(task: Task, now = new Date()): Task["status"] {
  if (task.status === "completed") {
    return "completed";
  }

  const endAt = getTaskDateTime(task, task.endTime);
  if (endAt && endAt.getTime() < now.getTime()) {
    return "missed";
  }

  return "scheduled";
}

export function getDisplayStatus(task: Task, now = new Date()): DisplayTaskStatus {
  const baseStatus = deriveTaskStatus(task, now);
  if (baseStatus !== "scheduled") {
    return baseStatus;
  }

  const startAt = getTaskDateTime(task, task.startTime);
  const endAt = getTaskDateTime(task, task.endTime);
  if (
    startAt &&
    endAt &&
    task.date &&
    isToday(parseISO(task.date)) &&
    now.getTime() >= startAt.getTime() &&
    now.getTime() <= endAt.getTime()
  ) {
    return "in_progress";
  }

  return "scheduled";
}

export function buildTimelineLayout(tasks: Task[]): TimelineLayout[] {
  const sortedTasks = [...tasks].sort((left, right) => {
    return (
      getMinutesFromTimeString(left.startTime!) -
      getMinutesFromTimeString(right.startTime!)
    );
  });

  const layouts: TimelineLayout[] = [];
  let active: Array<{ column: number; endMinutes: number }> = [];
  let maxColumns = 1;
  let groupStartIndex = 0;

  for (const [index, task] of sortedTasks.entries()) {
    const startMinutes = getMinutesFromTimeString(task.startTime!);
    const endMinutes = getMinutesFromTimeString(task.endTime!);
    active = active.filter((entry) => entry.endMinutes > startMinutes);

    if (active.length === 0 && index > groupStartIndex) {
      for (let groupIndex = groupStartIndex; groupIndex < layouts.length; groupIndex += 1) {
        layouts[groupIndex].groupColumns = maxColumns;
      }
      groupStartIndex = layouts.length;
      maxColumns = 1;
    }

    let column = 0;
    while (active.some((entry) => entry.column === column)) {
      column += 1;
    }
    active.push({ column, endMinutes });
    maxColumns = Math.max(maxColumns, active.length, column + 1);
    layouts.push({ column, groupColumns: maxColumns, task });
  }

  for (let groupIndex = groupStartIndex; groupIndex < layouts.length; groupIndex += 1) {
    layouts[groupIndex].groupColumns = maxColumns;
  }

  return layouts;
}

