



// types/index.ts
// Re-exports + legacy UI types
// Bridges old component imports (@/types) with new DTO types (@/types/task)

export type { TaskStatus, RepeatFrequency, TaskPriority} from "@/types/task";
import type { TaskLink, TaskStatus } from "@/types/task";


// ─── Screen ───────────────────────────────────────────────────────────────────
export type Screen = "home" | "detail" | "lists";

// ─── UI Task type ─────────────────────────────────────────────────────────────
// Used by components — mirrors TaskDTO but simpler
export interface Task {
  id:            string;
  title:         string;
  taskType?:     import("@/types/task").TaskType;
  meetingLink?:  string | null;
  location?:     string | null;
  durationMinutes?: number | null;
  listId:        string;
  completed:     boolean;
  dueDate:       string | null;   // "YYYY-MM-DD"
  dueTime:       string | null;   // "HH:MM"
  startTime?:    string | null;   // "HH:MM" — optional timeline start
  endTime?:      string | null;   // "HH:MM" — optional timeline end
  priority?:     import("@/types/task").TaskPriority;
  cdfTracking?:  boolean;
  repeat:        "none" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly" | "custom";
  repeatDays:    number[];
  repeatEndDate: string | null;
  closingSummary?: string;
  nextPlan?: string;
  status:        "overdue" | "today" | "tomorrow" | "next_week" | "future" | "nodate";
  hasRepeatIcon: boolean;
  links:         TaskLink[];       // ← add this
}

// ─── UI TaskList type ─────────────────────────────────────────────────────────
export interface TaskList {
  id:           string;
  name:         string;
  color:        string;
  taskCount:    number;
  overdueCount: number;
  isDefault?:   boolean;
}
// ─── UI TaskSection type ─────────────────────────────────────────────────────
export interface TaskSection {
  label: string;
  status: TaskStatus;
  tasks: Task[];
}

export interface AppState {
  updateList: (id: string, data: { name?: string; color?: string }) => void;
}