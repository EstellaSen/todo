import { describe, expect, it } from "vitest";
import {
  buildTimelineLayout,
  deriveTaskStatus,
  getDisplayStatus,
  getMinutesFromTimeString,
} from "@/lib/task-status";
import type { Task } from "@/lib/types";

const baseTask: Task = {
  completedAt: null,
  createdAt: "2026-03-15T00:00:00.000Z",
  date: "2026-03-15",
  endTime: "10:00",
  id: "1",
  notes: "",
  reminderMinutesBefore: 10,
  startTime: "09:00",
  status: "scheduled",
  title: "Focus block",
  updatedAt: "2026-03-15T00:00:00.000Z",
  userId: "user-1",
};

describe("task-status", () => {
  it("converts times to minutes", () => {
    expect(getMinutesFromTimeString("09:30")).toBe(570);
  });

  it("marks overdue tasks as missed", () => {
    expect(deriveTaskStatus(baseTask, new Date("2026-03-15T10:05:00"))).toBe("missed");
  });

  it("marks current tasks as in progress", () => {
    expect(getDisplayStatus(baseTask, new Date("2026-03-15T09:30:00"))).toBe(
      "in_progress",
    );
  });

  it("keeps completed tasks completed", () => {
    expect(
      deriveTaskStatus(
        {
          ...baseTask,
          status: "completed",
        },
        new Date("2026-03-15T12:00:00"),
      ),
    ).toBe("completed");
  });

  it("splits overlapping tasks into columns", () => {
    const layout = buildTimelineLayout([
      baseTask,
      {
        ...baseTask,
        id: "2",
        startTime: "09:30",
        endTime: "11:00",
      },
    ]);

    expect(layout).toHaveLength(2);
    expect(layout[0].groupColumns).toBe(2);
    expect(layout[1].column).toBe(1);
  });
});
