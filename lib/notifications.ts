import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import type { Database, Task } from "@/lib/types";

type DeliveryResult = {
  error?: string;
  ok: boolean;
};

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    return false;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export async function sendReminderEmail(
  task: Task,
  recipientEmail: string,
): Promise<DeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM_EMAIL;
  if (!apiKey || !from) {
    return { error: "Missing email provider configuration.", ok: false };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [recipientEmail],
      subject: `Upcoming task: ${task.title}`,
      html: `<p><strong>${task.title}</strong> starts at ${
        task.startTime ?? "the planned time"
      }.</p><p>${task.notes || "Open Tempo Todo to review the details."}</p>`,
    }),
  });

  return response.ok
    ? { ok: true }
    : { error: "Email provider rejected the request.", ok: false };
}

export async function sendReminderPush(
  task: Task,
  supabase: SupabaseClient<Database>,
): Promise<DeliveryResult> {
  if (!configureWebPush()) {
    return { error: "Missing VAPID configuration.", ok: false };
  }

  const { data, error } = await supabase
    .from("notification_subscriptions")
    .select("*")
    .eq("user_id", task.userId);

  if (error) {
    return { error: error.message, ok: false };
  }

  await Promise.all(
    (
      (data ?? []) as Array<
        Database["public"]["Tables"]["notification_subscriptions"]["Row"]
      >
    ).map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              auth: subscription.auth,
              p256dh: subscription.p256dh,
            },
          },
          JSON.stringify({
            body: task.notes || "Open your timeline to stay on track.",
            title: task.title,
          }),
        );
      } catch {
        // Ignore per-subscription errors so the rest can still send.
      }
    }),
  );

  return { ok: true };
}
