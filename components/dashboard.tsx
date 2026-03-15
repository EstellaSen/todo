"use client";

import { addDays, format, parseISO } from "date-fns";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { SidebarTaskList } from "@/components/sidebar-task-list";
import { TaskDialog } from "@/components/task-dialog";
import { Timeline } from "@/components/timeline";
import type { Task, TaskFormValues } from "@/lib/types";
import { getDisplayStatus } from "@/lib/task-status";

type DashboardProps = {
  initialDate: string;
  initialSidebarTasks: Task[];
  initialTasks: Task[];
  userEmail: string;
};

type DialogState =
  | { mode: "create"; defaults?: Partial<TaskFormValues> }
  | { mode: "edit"; task: Task }
  | null;

export function Dashboard({
  initialDate,
  initialSidebarTasks,
  initialTasks,
  userEmail,
}: DashboardProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [tasks, setTasks] = useState(initialTasks);
  const [sidebarTasks, setSidebarTasks] = useState(initialSidebarTasks);
  const [dialogState, setDialogState] = useState<DialogState>(null);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const dayLabel = useMemo(
    () => format(parseISO(selectedDate), "EEEE, MMM d"),
    [selectedDate],
  );

  const refreshTasks = useCallback(async (date = selectedDate) => {
    startTransition(async () => {
      const response = await fetch(`/api/tasks?date=${date}`);
      const data = (await response.json()) as {
        sidebarTasks: Task[];
        tasks: Task[];
      };
      setTasks(data.tasks);
      setSidebarTasks(data.sidebarTasks);
    });
  }, [selectedDate, startTransition]);

  useEffect(() => {
    if (selectedDate !== initialDate) {
      void refreshTasks(selectedDate);
    }
  }, [initialDate, refreshTasks, selectedDate]);

  const handleCompleteToggle = async (task: Task, completed: boolean) => {
    const response = await fetch(`/api/tasks/${task.id}/complete`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ completed }),
    });

    if (!response.ok) {
      setMessage("Could not update task status.");
      return;
    }

    const data = (await response.json()) as { task: Task };
    const nextTask = data.task;
    setTasks((current) =>
      current.map((item) => (item.id === nextTask.id ? nextTask : item)),
    );
    setSidebarTasks((current) =>
      current.map((item) => (item.id === nextTask.id ? nextTask : item)),
    );
  };

  const handleDelete = async (taskId: string) => {
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      setMessage("Could not delete task.");
      return;
    }

    setTasks((current) => current.filter((task) => task.id !== taskId));
    setSidebarTasks((current) => current.filter((task) => task.id !== taskId));
  };

  const handleSaveTask = async (values: TaskFormValues, taskId?: string) => {
    const isEdit = Boolean(taskId);
    const response = await fetch(isEdit ? `/api/tasks/${taskId}` : "/api/tasks", {
      method: isEdit ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      const result = (await response.json()) as { error?: string | Record<string, unknown> };
      setMessage(
        typeof result.error === "string"
          ? result.error
          : "Please check the form values and try again.",
      );
      return false;
    }

    setDialogState(null);
    void refreshTasks(values.date ?? selectedDate);
    setMessage(isEdit ? "Task updated." : "Task created.");
    return true;
  };

  const enablePushNotifications = async () => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setMessage("This browser does not support push notifications.");
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      setMessage("Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY.");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setMessage("Notification permission was not granted.");
      return;
    }

    const registration = await navigator.serviceWorker.register("/sw.js");
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });

    const response = await fetch("/api/push-subscriptions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(subscription),
    });

    setMessage(
      response.ok ? "Browser reminders enabled." : "Could not save push subscription.",
    );
  };

  const sortedSidebarTasks = [...sidebarTasks].sort((left, right) => {
    if (left.date && right.date) {
      return left.date.localeCompare(right.date);
    }
    if (!left.date && right.date) {
      return -1;
    }
    if (left.date && !right.date) {
      return 1;
    }
    return left.title.localeCompare(right.title);
  });

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <header className="glass-card flex flex-col gap-4 rounded-[28px] p-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-[#9f4924]">
            Tempo Todo
          </p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
            {dayLabel}
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Logged in as {userEmail}. Use the timeline to shape your day, then
            check tasks off when they are done.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <button
              className="rounded-full border border-stone-300 bg-white/70 px-4 py-2 text-sm"
              onClick={() =>
                setSelectedDate(format(addDays(parseISO(selectedDate), -1), "yyyy-MM-dd"))
              }
              type="button"
            >
              Previous
            </button>
            <input
              className="rounded-full border border-stone-300 bg-white/70 px-4 py-2 text-sm"
              onChange={(event) => setSelectedDate(event.target.value)}
              type="date"
              value={selectedDate}
            />
            <button
              className="rounded-full border border-stone-300 bg-white/70 px-4 py-2 text-sm"
              onClick={() =>
                setSelectedDate(format(addDays(parseISO(selectedDate), 1), "yyyy-MM-dd"))
              }
              type="button"
            >
              Next
            </button>
          </div>

          <button
            className="rounded-full bg-[#1f1b17] px-5 py-2.5 text-sm font-semibold text-white"
            onClick={() =>
              setDialogState({
                mode: "create",
                defaults: {
                  date: selectedDate,
                  reminderMinutesBefore: 10,
                },
              })
            }
            type="button"
          >
            New task
          </button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="glass-card rounded-[28px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Inbox and upcoming</h2>
              <p className="mt-1 text-sm text-stone-600">
                Tasks without time blocks and anything scheduled after the
                selected day.
              </p>
            </div>
            <button
              className="rounded-full border border-stone-300 px-4 py-2 text-xs uppercase tracking-[0.2em]"
              onClick={enablePushNotifications}
              type="button"
            >
              Enable push
            </button>
          </div>

          <div className="mt-4 grid gap-3">
            <div className="rounded-3xl bg-white/70 p-4">
              <p className="text-sm text-stone-600">Status note</p>
              <p className="mt-2 text-sm leading-6 text-stone-700">
                Running tasks glow amber, completed ones turn mint, and overdue
                work fades into rose.
              </p>
            </div>
            <SidebarTaskList
              onDelete={handleDelete}
              onEdit={(task) => setDialogState({ mode: "edit", task })}
              onToggleComplete={handleCompleteToggle}
              tasks={sortedSidebarTasks}
            />
          </div>
        </aside>

        <section className="glass-card rounded-[28px] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Daily timeline</h2>
              <p className="mt-1 text-sm text-stone-600">
                {tasks.length} tasks on the board. {isPending ? "Refreshing..." : "Live sync ready."}
              </p>
            </div>
            <div className="flex gap-2 text-xs uppercase tracking-[0.2em] text-stone-500">
              {[
                ["Scheduled", "bg-[#c96a36]"],
                ["In progress", "bg-[#d8a33c]"],
                ["Completed", "bg-[#7ab58c]"],
                ["Missed", "bg-[#c95a68]"],
              ].map(([label, color]) => (
                <span className="flex items-center gap-2" key={label}>
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <Timeline
            onAddAtTime={(startTime, endTime) =>
              setDialogState({
                mode: "create",
                defaults: {
                  date: selectedDate,
                  startTime,
                  endTime,
                  reminderMinutesBefore: 10,
                },
              })
            }
            onEdit={(task) => setDialogState({ mode: "edit", task })}
            onToggleComplete={handleCompleteToggle}
            selectedDate={selectedDate}
            tasks={tasks}
          />

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-stone-600">
            {message ? <span>{message}</span> : null}
            {tasks
              .filter((task) => getDisplayStatus(task) === "missed")
              .slice(0, 1)
              .map((task) => (
                <span key={task.id}>
                  &ldquo;{task.title}&rdquo; has already passed. Reschedule it
                  from the editor if needed.
                </span>
              ))}
          </div>
        </section>
      </div>

      <TaskDialog
        key={
          dialogState?.mode === "edit"
            ? dialogState.task.id
            : `create-${dialogState?.defaults?.date ?? "none"}-${
                dialogState?.defaults?.startTime ?? "none"
              }`
        }
        initialValues={
          dialogState?.mode === "edit"
            ? {
                date: dialogState.task.date ?? selectedDate,
                endTime: dialogState.task.endTime ?? "",
                notes: dialogState.task.notes,
                reminderMinutesBefore: dialogState.task.reminderMinutesBefore,
                startTime: dialogState.task.startTime ?? "",
                title: dialogState.task.title,
              }
            : {
                date: dialogState?.defaults?.date ?? selectedDate,
                endTime: dialogState?.defaults?.endTime ?? "",
                notes: "",
                reminderMinutesBefore:
                  dialogState?.defaults?.reminderMinutesBefore ?? 10,
                startTime: dialogState?.defaults?.startTime ?? "",
                title: "",
              }
        }
        isOpen={Boolean(dialogState)}
        mode={dialogState?.mode === "edit" ? "edit" : "create"}
        onClose={() => setDialogState(null)}
        onDelete={
          dialogState?.mode === "edit"
            ? async () => {
                await handleDelete(dialogState.task.id);
                setDialogState(null);
              }
            : undefined
        }
        onSubmit={(values) =>
          handleSaveTask(
            values,
            dialogState?.mode === "edit" ? dialogState.task.id : undefined,
          )
        }
      />
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}
