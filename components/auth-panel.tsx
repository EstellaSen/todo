"use client";

import { FormEvent, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function AuthPanel() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const supabase = createBrowserSupabaseClient();
    const redirectTo = new URL("/api/auth/callback", window.location.origin);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectTo.toString(),
      },
    });

    setLoading(false);
    setMessage(
      error
        ? error.message
        : "Magic link has been sent. Open it in your email to sign in.",
    );
  };

  return (
    <section className="glass-card w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/70">
      <div className="grid gap-8 p-6 md:grid-cols-[1.2fr_0.8fr] md:p-10">
        <div className="flex flex-col justify-between gap-10">
          <div className="space-y-5">
            <span className="inline-flex w-fit rounded-full border border-white/70 bg-white/60 px-4 py-1 text-sm uppercase tracking-[0.28em] text-[#9f4924]">
              Tempo Todo
            </span>
            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl leading-tight font-semibold md:text-6xl">
                Plan your day in blocks and keep every promise visible.
              </h1>
              <p className="max-w-xl text-lg leading-8 text-stone-600">
                A time-first todo board for daily focus, completion checks, and
                reminders that arrive before the moment slips by.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Time blocks", "Every task can live on a real schedule."],
              ["Checkbox flow", "Complete tasks from the timeline or the list."],
              ["Gentle reminders", "Email and browser push before start time."],
            ].map(([title, description]) => (
              <div
                className="rounded-3xl border border-white/60 bg-white/50 p-4"
                key={title}
              >
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-[#1f1b17] p-6 text-white shadow-2xl md:p-8">
          <div className="mb-8">
            <p className="text-sm uppercase tracking-[0.24em] text-[#d8a33c]">
              Sign in
            </p>
            <h2 className="mt-3 text-3xl font-semibold">Magic link login</h2>
            <p className="mt-3 text-sm leading-6 text-stone-300">
              Use your email address. No password flow, no account setup
              friction.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-sm text-stone-300">Email</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-white/8 px-4 py-3 outline-none ring-0 transition placeholder:text-stone-500 focus:border-[#d8a33c]"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <button
              className="w-full rounded-2xl bg-[#d8a33c] px-4 py-3 font-semibold text-[#1f1b17] transition hover:bg-[#e7b865] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={loading}
              type="submit"
            >
              {loading ? "Sending..." : "Send magic link"}
            </button>
          </form>

          <p className="mt-4 min-h-6 text-sm text-stone-300">{message}</p>
        </div>
      </div>
    </section>
  );
}

