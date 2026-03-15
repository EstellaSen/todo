"use client";

import { format, parseISO } from "date-fns";
import type { Task } from "@/lib/types";
import { getDisplayStatus } from "@/lib/task-status";

type SidebarTaskListProps = {
  onDelete: (taskId: string) => Promise<void> | void;
  onEdit: (task: Task) => void;
  onToggleComplete: (task: Task, completed: boolean) => Promise<void> | void;
  tasks: Task[];
};

export function SidebarTaskList({
  onDelete,
  onEdit,
  onToggleComplete,
  tasks,
}: SidebarTaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-stone-300 p-5 text-sm text-stone-600">
        No inbox or upcoming tasks yet. Add something for later, or create an
        untimed note for the day.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => {
        const status = getDisplayStatus(task);
        return (
          <article
            className="rounded-3xl border border-white/70 bg-white/72 p-4"
            key={task.id}
          >
            <div className="flex items-start gap-3">
              <input
                checked={task.status === "completed"}
                className="mt-1 h-4 w-4 accent-[#1f1b17]"
                onChange={(event) => onToggleComplete(task, event.target.checked)}
                type="checkbox"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{task.title}</h3>
                  <span className="rounded-full bg-stone-100 px-2 py-1 text-[11px] uppercase tracking-[0.18em] text-stone-500">
                    {status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-stone-600">
                  {task.date
                    ? format(parseISO(task.date), "MMM d")
                    : "No date"}{" "}
                  {task.startTime && task.endTime
                    ? `· ${task.startTime} - ${task.endTime}`
                    : "· Untimed"}
                </p>
                {task.notes ? (
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    {task.notes}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                className="rounded-full border border-stone-300 px-3 py-1.5 text-xs uppercase tracking-[0.2em]"
                onClick={() => onEdit(task)}
                type="button"
              >
                Edit
              </button>
              <button
                className="rounded-full border border-stone-300 px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-[#9f4924]"
                onClick={() => onDelete(task.id)}
                type="button"
              >
                Delete
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

