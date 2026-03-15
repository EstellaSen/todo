# Tempo Todo

Time-blocked todo application built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Features

- Email magic-link authentication with Supabase Auth
- Day timeline with timed tasks and completion checkboxes
- Sidebar for untimed and upcoming tasks
- Browser push registration and reminder delivery endpoint
- Supabase SQL migration with row-level security

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the values.
2. Install dependencies with `npm install`.
3. Apply the SQL migration in `supabase/migrations`.
4. Run `npm run dev`.

## Reminder scheduling

Call `POST /api/internal/send-reminders` every minute with:

```bash
curl -X POST http://localhost:3000/api/internal/send-reminders \
  -H "authorization: Bearer $CRON_SECRET"
```

In production, schedule this with Supabase cron or another scheduler.

