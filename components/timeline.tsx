"use client";

import clsx from "clsx";
import type { Task } from "@/lib/types";
import {
  buildTimelineLayout,
  getDisplayStatus,
  getMinutesFromTimeString,
} from "@/lib/task-status";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const PIXELS_PER_MINUTE = 64 / 60;

type TimelineProps = {
  onAddAtTime: (startTime: string, endTime: string) => void;
  onEdit: (task: Task) => void;
  onToggleComplete: (task: Task, completed: boolean) => Promise<void> | void;
  selectedDate: string;
  tasks: Task[];
};

export function Timeline({
  onAddAtTime,
  onEdit,
  onToggleComplete,
  tasks,
}: TimelineProps) {
  const timedTasks = tasks.filter((task) => task.startTime && task.endTime);
  const untimedTasks = tasks.filter((task) => !task.startTime || !task.endTime);
  const layout = buildTimelineLayout(timedTasks);

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/70 bg-[rgba(255,255,255,0.54)]">
      <div className="flex h-[calc(24_*_64px)] min-h-[720px] overflow-auto">
        <div className="w-20 flex-none border-r border-[color:var(--line)] bg-white/35">
          {HOURS.map((hour) => (
            <div
              className="relative h-16 border-b border-[color:var(--line)] px-3 pt-2 text-xs uppercase tracking-[0.18em] text-stone-500"
              key={hour}
            >
              {String(hour).padStart(2, "0")}:00
            </div>
          ))}
        </div>

        <div className="timeline-grid relative min-w-0 flex-1">
          <button
            className="absolute right-4 top-4 z-10 rounded-full border border-stone-300 bg-white/85 px-4 py-2 text-xs uppercase tracking-[0.2em]"
            onClick={() => onAddAtTime("09:00", "10:00")}
            type="button"
          >
            Quick add 09:00
          </button>

          {HOURS.map((hour) => (
            <button
              className="relative block h-16 w-full border-b border-[color:var(--line)] text-left transition hover:bg-[#c96a36]/5"
              key={`slot-${hour}`}
              onClick={() =>
                onAddAtTime(
                  `${String(hour).padStart(2, "0")}:00`,
                  `${String(Math.min(hour + 1, 23)).padStart(2, "0")}:00`,
                )
              }
              type="button"
            />
          ))}

          {layout.map((item) => {
            const status = getDisplayStatus(item.task);
            const startMinutes = getMinutesFromTimeString(item.task.startTime!);
            const endMinutes = getMinutesFromTimeString(item.task.endTime!);
            const top = startMinutes * PIXELS_PER_MINUTE;
            const height = Math.max((endMinutes - startMinutes) * PIXELS_PER_MINUTE, 48);
            const width = `${100 / item.groupColumns}%`;
            const left = `${(100 / item.groupColumns) * item.column}%`;

            return (
              <article
                className={clsx(
                  "task-block absolute z-20 rounded-[24px] px-4 py-3 text-left shadow-lg transition hover:scale-[1.01]",
                  status === "completed" && "bg-[#7ab58c]/90 text-white",
                  status === "in_progress" && "bg-[#d8a33c]/92 text-[#1f1b17]",
                  status === "missed" && "bg-[#c95a68]/86 text-white",
                  status === "scheduled" && "bg-[#c96a36]/88 text-white",
                )}
                key={item.task.id}
                onClick={() => onEdit(item.task)}
                style={{
                  height,
                  left: `calc(${left} + 8px)`,
                  top,
                  width: `calc(${width} - 12px)`,
                }}
              >
                <div className="flex items-start gap-3">
                  <input
                    checked={item.task.status === "completed"}
                    className="mt-1 h-4 w-4 flex-none accent-[#1f1b17]"
                    onChange={(event) => {
                      event.stopPropagation();
                      void onToggleComplete(item.task, event.target.checked);
                    }}
                    onClick={(event) => event.stopPropagation()}
                    type="checkbox"
                  />
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-[0.18em] opacity-75">
                      {item.task.startTime} - {item.task.endTime}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-base font-semibold">
                      {item.task.title}
                    </h3>
                    {item.task.notes ? (
                      <p className="mt-2 line-clamp-3 text-sm opacity-90">
                        {item.task.notes}
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}

          {untimedTasks.length > 0 ? (
            <div className="absolute bottom-3 left-3 right-3 rounded-[24px] border border-dashed border-stone-300 bg-white/78 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                Untimed for this day
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {untimedTasks.map((task) => (
                  <button
                    className="rounded-full bg-stone-100 px-3 py-2 text-sm"
                    key={task.id}
                    onClick={() => onEdit(task)}
                    type="button"
                  >
                    {task.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

