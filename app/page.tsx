import { format } from "date-fns";
import { AuthPanel } from "@/components/auth-panel";
import { Dashboard } from "@/components/dashboard";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { listTasksForDate } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="page-shell flex min-h-screen items-center justify-center px-6 py-10">
        <AuthPanel />
      </main>
    );
  }

  const selectedDate = format(new Date(), "yyyy-MM-dd");
  const initialData = await listTasksForDate(supabase, user.id, selectedDate);

  return (
    <main className="page-shell min-h-screen px-4 py-4 sm:px-6 sm:py-6">
      <Dashboard
        initialDate={selectedDate}
        initialSidebarTasks={initialData.sidebarTasks}
        initialTasks={initialData.tasks}
        userEmail={user.email ?? ""}
      />
    </main>
  );
}

