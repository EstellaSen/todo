create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  notes text default '',
  date date,
  start_time time,
  end_time time,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'missed')),
  reminder_minutes_before integer not null default 10 check (reminder_minutes_before >= 0 and reminder_minutes_before <= 120),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint task_time_pair check (
    (start_time is null and end_time is null) or
    (start_time is not null and end_time is not null and start_time < end_time)
  )
);

create table if not exists public.notification_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.notification_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  channel text not null check (channel in ('email', 'push')),
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  status text not null check (status in ('sent', 'failed'))
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

create or replace view public.tasks_with_schedule as
select
  t.*,
  (t.date::timestamp + t.start_time - make_interval(mins => t.reminder_minutes_before)) at time zone 'utc' as remind_at
from public.tasks t
where t.date is not null and t.start_time is not null;

alter table public.tasks enable row level security;
alter table public.notification_subscriptions enable row level security;
alter table public.notification_delivery_logs enable row level security;

create policy "Users can manage their own tasks"
on public.tasks
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage their own push subscriptions"
on public.notification_subscriptions
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can read logs for their own tasks"
on public.notification_delivery_logs
for select
using (
  exists (
    select 1
    from public.tasks
    where tasks.id = notification_delivery_logs.task_id
      and tasks.user_id = auth.uid()
  )
);

