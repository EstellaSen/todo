import { z } from "zod";

const nullableTime = z.string().regex(/^\d{2}:\d{2}$/).or(z.literal("")).nullable();
const taskShape = {
  date: z.string().date().nullable().optional(),
  endTime: nullableTime.optional(),
  notes: z.string().max(2000).default(""),
  reminderMinutesBefore: z.number().int().min(0).max(120).default(10),
  startTime: nullableTime.optional(),
  title: z.string().trim().min(1).max(120),
};
type TaskInputLike = {
  endTime?: string | null;
  startTime?: string | null;
};

function withTimeValidation<T extends TaskInputLike>(schema: z.ZodType<T>) {
  return schema
    .refine(
      (input) =>
        (Boolean(input.startTime) && Boolean(input.endTime)) ||
        (!input.startTime && !input.endTime),
      {
        message: "Start time and end time must be provided together.",
        path: ["startTime"],
      },
    )
    .refine(
      (input) =>
        !input.startTime ||
        !input.endTime ||
        input.startTime < input.endTime,
      {
        message: "Start time must be earlier than end time.",
        path: ["endTime"],
      },
    );
}

export const createTaskSchema = withTimeValidation(z.object(taskShape));

export const updateTaskSchema = withTimeValidation(z.object(taskShape).partial());

export const completeTaskSchema = z.object({
  completed: z.boolean(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    auth: z.string().min(1),
    p256dh: z.string().min(1),
  }),
});
