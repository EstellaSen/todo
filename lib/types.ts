export type TaskStatus = "scheduled" | "completed" | "missed";
export type DisplayTaskStatus = TaskStatus | "in_progress";

export type Task = {
  completedAt: string | null;
  createdAt: string;
  date: string | null;
  endTime: string | null;
  id: string;
  notes: string;
  reminderMinutesBefore: number;
  startTime: string | null;
  status: TaskStatus;
  title: string;
  updatedAt: string;
  userId: string;
};

export type TaskFormValues = {
  date: string | null;
  endTime: string;
  notes: string;
  reminderMinutesBefore: number;
  startTime: string;
  title: string;
};

export type Database = {
  public: {
    Tables: {
      notification_delivery_logs: {
        Relationships: [
          {
            columns: ["task_id"];
            foreignKeyName: "notification_delivery_logs_task_id_fkey";
            referencedColumns: ["id"];
            referencedRelation: "tasks";
          },
        ];
        Insert: {
          channel: string;
          scheduled_for: string;
          sent_at?: string | null;
          status: string;
          task_id: string;
        };
        Row: {
          channel: string;
          id: string;
          scheduled_for: string;
          sent_at: string | null;
          status: string;
          task_id: string;
        };
        Update: {
          channel?: string;
          scheduled_for?: string;
          sent_at?: string | null;
          status?: string;
          task_id?: string;
        };
      };
      notification_subscriptions: {
        Relationships: [];
        Insert: {
          auth: string;
          endpoint: string;
          p256dh: string;
          user_id: string;
        };
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          p256dh: string;
          user_id: string;
        };
        Update: {
          auth?: string;
          endpoint?: string;
          p256dh?: string;
          user_id?: string;
        };
      };
      tasks: {
        Relationships: [];
        Insert: {
          completed_at?: string | null;
          date?: string | null;
          end_time?: string | null;
          notes?: string | null;
          reminder_minutes_before?: number;
          start_time?: string | null;
          status?: TaskStatus;
          title: string;
          user_id: string;
        };
        Row: {
          completed_at: string | null;
          created_at: string;
          date: string | null;
          end_time: string | null;
          id: string;
          notes: string | null;
          reminder_minutes_before: number;
          start_time: string | null;
          status: TaskStatus;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          date?: string | null;
          end_time?: string | null;
          notes?: string | null;
          reminder_minutes_before?: number;
          start_time?: string | null;
          status?: TaskStatus;
          title?: string;
        };
      };
    };
    Views: {
      tasks_with_schedule: {
        Relationships: [];
        Row: Database["public"]["Tables"]["tasks"]["Row"] & {
          remind_at: string;
        };
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
