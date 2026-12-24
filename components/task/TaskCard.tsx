
// components/task/TaskCard.tsx
"use client";

import { CalendarDays, AlertCircle, RepeatIcon, MapPin, Timer, Video } from "lucide-react";
import { TaskCheckbox } from "@/components/task/TaskCheckbox";
import { cn } from "@/lib/cn";
import type { Task, TaskList } from "@/types";
import { sanitizeRichText } from "@/components/task/RichTextEditor";

const LEFT_BORDER: Record<string, string> = {
  overdue: "var(--color-overdue)",
  soon: "var(--color-warning)",
  today: "var(--color-today)",
  tomorrow: "var(--color-accent)",
  next_week: "var(--color-primary)",
  future: "var(--color-text-secondary)",
  nodate: "var(--color-text-hint)",
};

const DATE_COLOR: Record<string, string> = {
  overdue: "var(--color-overdue)",
  soon: "var(--color-warning)",
  today: "var(--color-today)",
  tomorrow: "var(--color-accent)",
  next_week: "var(--color-primary)",
  future: "var(--color-text-secondary)",
  nodate: "var(--color-text-hint)",
};

interface TaskCardProps {
  task: Task;
  list?: TaskList;
  onToggle: (taskId: string) => Promise<void>;
  onClick: (task: Task) => void;
  isToggling?: boolean;
}

export function TaskCard({
  task,
  list,
  onToggle,
  onClick,
  isToggling = false,
}: TaskCardProps) {
  const handleToggle = async (taskId: string) => {
    await onToggle(taskId);
  };

  const dateStr = task.dueDate
    ? formatDisplayDate(task.dueDate)
    : null;

  return (
    <div
      onClick={() => onClick(task)}
      className={cn(
        "flex items-start gap-3 rounded-card shadow-card cursor-pointer select-none",
        "transition-all duration-200 active:scale-[0.98]",
      )}
      style={{
        backgroundColor: task.completed
          ? "color-mix(in srgb, var(--color-bg-card) 70%, var(--color-bg-app))"
          : "var(--color-bg-card)",
        borderLeft: `3px solid ${LEFT_BORDER[task.status] ?? "var(--color-border-default)"}`,
        padding: "14px 16px",
        marginBottom: "8px",
        opacity: task.completed ? 0.72 : 1,
        transition: "transform 0.15s ease",
      }}
    >
      {/* Checkbox */}
      <TaskCheckbox
        taskId={task.id}
        completed={task.completed}
        onToggle={handleToggle}
        isToggling={isToggling}
      />

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Title */}
        <div
          className="leading-snug truncate transition-all duration-300"
          style={{
            fontSize: "var(--text-md)",
            color: task.completed
              ? "var(--color-text-hint)"
              : "var(--color-text-primary)",
            textDecoration:
              task.completed ? "line-through" : "none",
            opacity: task.completed ? 0.6 : 1,
          }}
        >
          <span dangerouslySetInnerHTML={{ __html: sanitizeRichText(task.title) }} />
        </div>

        {(task.closingSummary || (task.repeat !== "none" && task.nextPlan)) && (
          <div className="mt-2 space-y-1.5">
            {task.closingSummary && (
              <div
                className="rounded-[8px] px-2.5 py-2"
                style={{ backgroundColor: "var(--color-bg-app)", border: "1px solid var(--color-border-default)" }}
              >
                <p className="font-semibold" style={{ fontSize: "var(--text-xs)", color: "var(--color-success)" }}>
                  CLOSED TODAY
                </p>
                <p className="mt-0.5 whitespace-pre-wrap" style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
                  {task.closingSummary}
                </p>
              </div>
            )}
            {task.repeat !== "none" && task.nextPlan && (
              <div
                className="rounded-[8px] px-2.5 py-2"
                style={{ backgroundColor: "var(--color-bg-app)", border: "1px solid var(--color-border-default)" }}
              >
                <p className="font-semibold" style={{ fontSize: "var(--text-xs)", color: "var(--color-primary)" }}>
                  STARTS NEXT
                </p>
                <p className="mt-0.5 whitespace-pre-wrap" style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
                  {task.nextPlan}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Meta row */}
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {task.taskType === "event" && (
            <>
              <span
                className="flex items-center gap-1 rounded-badge px-2 py-0.5 font-semibold"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-primary)",
                  backgroundColor: "color-mix(in srgb, var(--color-primary) 12%, var(--color-bg-card))",
                  border: "1px solid color-mix(in srgb, var(--color-primary) 30%, transparent)",
                }}
              >
                <Video aria-hidden="true" style={{ width: "11px", height: "11px" }} />
                Event
              </span>
              {task.location && (
                <span
                  className="flex items-center gap-1"
                  style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}
                >
                  <MapPin aria-hidden="true" style={{ width: "11px", height: "11px" }} />
                  {task.location}
                </span>
              )}
              {task.durationMinutes && (
                <span
                  className="flex items-center gap-1"
                  style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}
                >
                  <Timer aria-hidden="true" style={{ width: "11px", height: "11px" }} />
                  {formatDuration(task.durationMinutes)}
                </span>
              )}
              {task.meetingLink && (
                <a
                  href={task.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="flex items-center gap-1"
                  style={{ fontSize: "var(--text-xs)", color: "var(--color-primary)" }}
                >
                  <Video aria-hidden="true" style={{ width: "11px", height: "11px" }} />
                  Join
                </a>
              )}
            </>
          )}

          {/* Due date */}
          <span
            className="rounded-badge px-2 py-0.5 font-semibold"
            style={{
              fontSize: "var(--text-xs)",
              color: task.priority === "A" ? "var(--color-overdue)" : "var(--color-text-secondary)",
              backgroundColor: "var(--color-bg-app)",
              border: "1px solid var(--color-border-default)",
            }}
            aria-label={`Priority ${task.priority ?? "C"}`}
          >
            {task.priority ?? "C"}
          </span>

          {dateStr && (
            <span
              className="flex items-center gap-1"
              style={{
                fontSize: "var(--text-sm)",
                color: DATE_COLOR[task.status] ?? "var(--color-text-hint)",
              }}
            >
              {task.status === "overdue" ? (
                <AlertCircle style={{ width: "11px", height: "11px" }} />
              ) : (
                <CalendarDays style={{ width: "11px", height: "11px" }} />
              )}
              {dateStr}
              {task.dueTime && (
                <span style={{ opacity: 0.8 }}>
                  · {formatTime(task.dueTime)}
                </span>
              )}
            </span>
          )}

          {/* Link on card */}
          {task.links && task.links.length > 0 && (
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-badge"
              style={{
                fontSize:        "var(--text-xs)",
                color:           "var(--color-primary)",
                backgroundColor: "rgba(30,139,195,0.1)",
                border:          "1px solid rgba(30,139,195,0.2)",
              }}
            >
              <span style={{ fontSize: "10px" }}>🔗</span>
              <span style={{ fontWeight: 600 }}>
                {task.links.length} link{task.links.length !== 1 ? "s" : ""}
              </span>
            </div>
          )}

          {/* List badge */}
          {/* {list && !list.isDefault && (
            <span
              className="flex items-center gap-1 px-2 py-0.5 rounded-badge"
              style={{
                fontSize:        "var(--text-xs)",
                color:           list.color ?? "var(--color-primary)",
                backgroundColor: list.color
                  ? `${list.color}18`
                  : "rgba(30,139,195,0.1)",
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: list.color ?? "var(--color-primary)" }}
              />
              {list.name}
            </span>
          )} */}

          {/* List badge — only show for non-default lists */}
          {list && list.id !== "default" && !list.isDefault && (
            <span
              className="flex items-center gap-1 px-2 py-0.5 rounded-badge"
              style={{
                fontSize: "var(--text-xs)",
                color: list.color ?? "var(--color-primary)",
                backgroundColor: list.color
                  ? `${list.color}18`
                  : "rgba(30,139,195,0.1)",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  backgroundColor: list.color ?? "var(--color-primary)",
                  flexShrink: 0,
                  display: "inline-block",
                }}
              />
              {list.name}
            </span>
          )}

          {/* Repeat icon */}
          {task.repeat !== "none" && (
            <RepeatIcon
              style={{
                width: "11px",
                height: "11px",
                color: "var(--color-repeat)",
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const d = new Date(year, month - 1, day);
  const today = new Date();
  const tom = new Date(today);
  tom.setDate(today.getDate() + 1);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(d, today)) return "Today";
  if (isSameDay(d, tom)) return "Tomorrow";

  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
}
