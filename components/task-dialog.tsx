"use client";

import { FormEvent, useState } from "react";
import type { TaskFormValues } from "@/lib/types";

type TaskDialogProps = {
  initialValues: TaskFormValues;
  isOpen: boolean;
  mode: "create" | "edit";
  onClose: () => void;
  onDelete?: () => Promise<void> | void;
  onSubmit: (values: TaskFormValues) => Promise<boolean>;
};

export function TaskDialog({
  initialValues,
  isOpen,
  mode,
  onClose,
  onDelete,
  onSubmit,
}: TaskDialogProps) {
  const [values, setValues] = useState<TaskFormValues>(initialValues);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!values.title.trim()) {
      setError("Title is required.");
      return;
    }

    if ((values.startTime && !values.endTime) || (!values.startTime && values.endTime)) {
      setError("Start time and end time must be provided together.");
      return;
    }

    if (
      values.startTime &&
      values.endTime &&
      values.startTime >= values.endTime
    ) {
      setError("Start time must be earlier than end time.");
      return;
    }

    setLoading(true);
    const ok = await onSubmit(values);
    setLoading(false);
    if (!ok) {
      setError("Could not save the task.");
      return;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="glass-card w-full max-w-xl rounded-[30px] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-[#9f4924]">
              {mode === "edit" ? "Edit task" : "New task"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {mode === "edit" ? "Refine the block" : "Add a time block"}
            </h2>
          </div>
          <button
            className="rounded-full border border-stone-300 px-3 py-1 text-sm"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-2">
            <span className="text-sm text-stone-600">Title</span>
            <input
              className="w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
              onChange={(event) =>
                setValues((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Plan sprint review"
              value={values.title}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm text-stone-600">Notes</span>
            <textarea
              className="min-h-28 w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
              onChange={(event) =>
                setValues((current) => ({ ...current, notes: event.target.value }))
              }
              placeholder="Optional details, links, or outcome notes"
              value={values.notes}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-2">
              <span className="text-sm text-stone-600">Date</span>
              <input
                className="w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
                onChange={(event) =>
                  setValues((current) => ({ ...current, date: event.target.value }))
                }
                type="date"
                value={values.date ?? ""}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-stone-600">Start</span>
              <input
                className="w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    startTime: event.target.value,
                  }))
                }
                type="time"
                value={values.startTime ?? ""}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-stone-600">End</span>
              <input
                className="w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
                onChange={(event) =>
                  setValues((current) => ({ ...current, endTime: event.target.value }))
                }
                type="time"
                value={values.endTime ?? ""}
              />
            </label>
          </div>

          <label className="block space-y-2">
            <span className="text-sm text-stone-600">Reminder</span>
            <select
              className="w-full rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 outline-none focus:border-[#c96a36]"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  reminderMinutesBefore: Number(event.target.value),
                }))
              }
              value={values.reminderMinutesBefore}
            >
              {[0, 5, 10, 15, 30].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes === 0 ? "At start time" : `${minutes} minutes before`}
                </option>
              ))}
            </select>
          </label>

          {error ? <p className="text-sm text-[#9f2424]">{error}</p> : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {onDelete ? (
                <button
                  className="rounded-full border border-[#c95a68] px-4 py-2 text-sm text-[#9f2436]"
                  onClick={onDelete}
                  type="button"
                >
                  Delete task
                </button>
              ) : null}
            </div>
            <div className="flex gap-2">
              <button
                className="rounded-full border border-stone-300 px-4 py-2 text-sm"
                onClick={onClose}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-full bg-[#1f1b17] px-5 py-2 text-sm font-semibold text-white"
                disabled={loading}
                type="submit"
              >
                {loading ? "Saving..." : mode === "edit" ? "Save changes" : "Create task"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
