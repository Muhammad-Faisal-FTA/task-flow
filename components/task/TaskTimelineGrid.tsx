"use client";

import type { KeyboardEvent, MouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { TaskCheckbox } from "@/components/task/TaskCheckbox";
import { TaskTimerLabel } from "@/components/task/TaskTimerLabel";
import type { Task } from "@/types";
import type { PositionedTask } from "@/utils/positionTimelineTasks";
import { sanitizeRichText } from "@/components/task/RichTextEditor";

interface Props {
  tasks: PositionedTask[];
  startHour: number;
  endHour: number;
  height: number;
  initialScrollHour: number;
  currentMinute: number;
  showCurrentTime: boolean;
  onClick: (event: MouseEvent<HTMLDivElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onTaskClick: (task: Task) => void;
  onToggle: (taskId: string) => Promise<void>;
  isToggling: (taskId: string) => boolean;
  onTaskTimeChange?: (task: Task, startTime: string, endTime: string) => Promise<boolean | void>;
}

const HOUR_HEIGHT = 64;

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour >= 12 ? "PM" : "AM"}`;
}

function timeLabel(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

function currentTimeLabel(minuteOfDay: number) {
  const hour = Math.floor(minuteOfDay / 60);
  const minute = Math.floor(minuteOfDay % 60);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function snapTimelineMinute(minute: number): number {
  return Math.round(minute / 15) * 15;
}

function formatTimelineTime(minute: number): string {
  const hour = Math.floor(minute / 60);
  const minutePart = minute % 60;
  return `${String(hour).padStart(2, "0")}:${String(minutePart).padStart(2, "0")}`;
}

export function shouldUseTimelineLongPress(pointerType: string): boolean {
  return pointerType === "touch" || pointerType === "pen";
}

interface DragState {
  taskId: string;
  task: Task;
  startY: number;
  originalStart: number;
  originalEnd: number;
  currentStart: number;
  currentEnd: number;
}

function getScrollViewportHeight(element: HTMLElement) {
  let parent = element.parentElement;
  while (parent) {
    const overflowY = window.getComputedStyle(parent).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") return parent.clientHeight;
    parent = parent.parentElement;
  }
  return window.innerHeight;
}

export function TaskTimelineGrid({ tasks, startHour, endHour, height, initialScrollHour, currentMinute, showCurrentTime, onClick, onKeyDown, onTaskClick, onToggle, isToggling, onTaskTimeChange }: Props) {
  const currentHourRef = useRef<HTMLDivElement>(null);
  const didAutoScroll = useRef(false);
  const [scrollTail, setScrollTail] = useState<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchContextMenuBlockRef = useRef(false);
  const pendingTouchRef = useRef<{
    event: ReactPointerEvent<HTMLDivElement>;
    task: Task;
    start: number;
    end: number;
  } | null>(null);

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  useEffect(() => {
    if (!currentHourRef.current) return;
    const updateTailSpace = () => {
      const viewportHeight = getScrollViewportHeight(currentHourRef.current!);
      setScrollTail(Math.max(0, viewportHeight - (endHour - initialScrollHour) * HOUR_HEIGHT));
    };
    updateTailSpace();
    window.addEventListener("resize", updateTailSpace);
    return () => window.removeEventListener("resize", updateTailSpace);
  }, [endHour, initialScrollHour]);

  useEffect(() => {
    if (!currentHourRef.current || scrollTail === null || didAutoScroll.current) return;
    if (typeof currentHourRef.current.scrollIntoView === "function") {
      currentHourRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    didAutoScroll.current = true;
  }, [initialScrollHour, scrollTail]);

  const beginDrag = (event: ReactPointerEvent<HTMLDivElement>, task: Task, start: number, end: number) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button")) return;

    if (shouldUseTimelineLongPress(event.pointerType)) {
      suppressClickRef.current = false;
      pendingTouchRef.current = { event, task, start, end };
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = setTimeout(() => {
        const pending = pendingTouchRef.current;
        if (!pending) return;

        pending.event.preventDefault();
        pending.event.currentTarget.setPointerCapture?.(pending.event.pointerId);
        suppressClickRef.current = true;
        const nextDrag = {
          taskId: pending.task.id,
          task: pending.task,
          startY: pending.event.clientY,
          originalStart: pending.start,
          originalEnd: pending.end,
          currentStart: pending.start,
          currentEnd: pending.end,
        };
        dragRef.current = nextDrag;
        setDrag(nextDrag);
        pendingTouchRef.current = null;
        touchContextMenuBlockRef.current = true;
      }, 350);
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    suppressClickRef.current = false;
    const nextDrag = {
      taskId: task.id,
      task,
      startY: event.clientY,
      originalStart: start,
      originalEnd: end,
      currentStart: start,
      currentEnd: end,
    };
    dragRef.current = nextDrag;
    setDrag(nextDrag);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pendingTouchRef.current) {
      const pending = pendingTouchRef.current;
      if (Math.abs(event.clientY - pending.event.clientY) > 8) {
        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
        pendingTouchRef.current = null;
      }
      return;
    }

    const current = dragRef.current;
    if (!current) return;

    const deltaMinutes = snapTimelineMinute((event.clientY - current.startY) / HOUR_HEIGHT * 60);
    const duration = Math.max(30, current.originalEnd - current.originalStart);
    const minimumStart = startHour * 60;
    const maximumStart = endHour * 60 - duration;
    const currentStart = Math.max(minimumStart, Math.min(maximumStart, current.originalStart + deltaMinutes));
    const nextDrag = {
      ...current,
      currentStart,
      currentEnd: currentStart + duration,
    };
    dragRef.current = nextDrag;
    setDrag(nextDrag);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pendingTouchRef.current) {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
      pendingTouchRef.current = null;
      touchContextMenuBlockRef.current = false;
      return;
    }

    const current = dragRef.current;
    if (!current) return;

    event.currentTarget.releasePointerCapture?.(event.pointerId);
    touchContextMenuBlockRef.current = false;
    if (event.type === "pointerup" && current.currentStart !== current.originalStart) {
      suppressClickRef.current = true;
      void onTaskTimeChange?.(
        current.task,
        formatTimelineTime(current.currentStart),
        formatTimelineTime(current.currentEnd),
      );
    }
    dragRef.current = null;
    setDrag(null);
  };

  return (
    <>
      <div className="flex" style={{ backgroundColor: "var(--color-bg-app)" }}>
        <div className="w-12 flex-shrink-0 sm:w-14" style={{ height }}>
          {Array.from({ length: endHour - startHour }, (_, index) => (
            <div ref={startHour + index === initialScrollHour ? currentHourRef : undefined} key={index} className="flex items-start justify-end pr-2" style={{ height: HOUR_HEIGHT, color: "var(--color-text-hint)", fontSize: "var(--text-xs)" }}>
              {hourLabel(startHour + index)}
            </div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height, padding: "0 4px" }} onClick={onClick} role="button" tabIndex={0} aria-label="Click a time to add a task" onKeyDown={onKeyDown}>
          <span className="pointer-events-none absolute left-2 top-2 z-[1] rounded px-1.5 py-1" style={{ backgroundColor: "var(--color-bg-card)", color: "var(--color-text-hint)", fontSize: "var(--text-xs)" }}>Click a time to add a task</span>
          {Array.from({ length: endHour - startHour + 1 }, (_, index) => (
            <div key={index} className="absolute inset-x-0 border-t" style={{ top: index * HOUR_HEIGHT, borderColor: "var(--color-border-default)" }} />
          ))}
          {showCurrentTime && currentMinute >= startHour * 60 && currentMinute < endHour * 60 && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-[3] flex items-center" style={{ top: (currentMinute - startHour * 60) * (HOUR_HEIGHT / 60) }}>
              <span className="absolute left-0 z-[1] translate-y-1/2 rounded-full px-1.5 py-0.5 font-semibold" style={{ backgroundColor: "var(--color-bg-card)", color: "var(--color-primary)", fontSize: 10 }}>
                {currentTimeLabel(currentMinute)}
              </span>
              <span className="h-0.5 w-full" style={{ backgroundColor: "var(--color-primary)", boxShadow: "0 0 6px var(--color-primary)" }} />
              <span className="absolute left-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ borderColor: "var(--color-primary)", backgroundColor: "var(--color-bg-app)" }} />
            </div>
          )}
          {tasks.map(({ task, start, end, lane, laneCount }) => {
            if (end <= startHour * 60 || start >= endHour * 60) return null;
            const isDragging = drag?.taskId === task.id;
            const displayStart = isDragging ? drag.currentStart : start;
            const displayEnd = isDragging ? drag.currentEnd : end;
            const top = Math.max(0, (displayStart - startHour * 60) * (HOUR_HEIGHT / 60));
            const blockHeight = Math.min(height - top, Math.max(30, displayEnd - displayStart) * (HOUR_HEIGHT / 60));
            const gap = 4;
            const isOverdue = task.status === "overdue" && !task.completed;
            return (
              <div
                key={task.id}
                onClick={(event) => {
                  event.stopPropagation();
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  onTaskClick(task);
                }}
                onPointerDown={(event) => beginDrag(event, task, start, end)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onContextMenu={(event) => {
                  if (touchContextMenuBlockRef.current) event.preventDefault();
                }}
                className="absolute flex cursor-grab gap-2 overflow-hidden rounded-[8px] px-2 py-1 text-left shadow-card transition-transform active:cursor-grabbing active:scale-[0.98]"
                style={{
                  top,
                  height: blockHeight,
                  left: `calc(${(lane * 100) / laneCount}% + ${gap / 2}px)`,
                  width: `calc(${100 / laneCount}% - ${gap}px)`,
                  zIndex: isDragging ? 10 : 2,
                  touchAction: isDragging ? "none" : "pan-y",
                  backgroundColor: task.completed
                    ? "color-mix(in srgb, var(--color-primary) 35%, var(--color-bg-card))"
                    : isOverdue
                      ? "var(--color-overdue)"
                      : "var(--color-primary)",
                  color: "var(--color-text-primary)",
                  opacity: isDragging ? 0.92 : task.completed ? 0.72 : 1,
                  boxShadow: isDragging ? "0 10px 24px rgba(0,0,0,0.35)" : undefined,
                }}
              >
                <TaskCheckbox taskId={task.id} completed={task.completed} onToggle={onToggle} isToggling={isToggling(task.id)} />
                <div className="min-w-0 flex-1">
                  <span
                    className="block truncate font-semibold"
                    style={{ fontSize: "var(--text-sm)", textDecoration: task.completed ? "line-through" : "none", opacity: task.completed ? 0.6 : 1 }}
                    dangerouslySetInnerHTML={{ __html: sanitizeRichText(task.title) }}
                  />
                  <span className="block truncate" style={{ fontSize: "var(--text-xs)", opacity: 0.8 }}>
                    {isDragging
                      ? `${timeLabel(formatTimelineTime(displayStart))} - ${timeLabel(formatTimelineTime(displayEnd))}`
                      : `${timeLabel(task.startTime ?? task.dueTime!)}${task.endTime ? ` - ${timeLabel(task.endTime)}` : " - 1 hr"}`}
                  </span>
                  <TaskTimerLabel task={task} />
                  <span className="mt-1 inline-block rounded px-1 font-semibold" style={{ fontSize: 10, backgroundColor: "rgba(255,255,255,0.2)" }}>{task.priority ?? "C"}</span>
                  {isOverdue && (
                    <span
                      className="ml-1 inline-block rounded px-1 font-semibold uppercase"
                      style={{ fontSize: 10, backgroundColor: "rgba(255,255,255,0.2)" }}
                      aria-label="Overdue status"
                    >
                      Overdue
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* Keep late hours alignable through the app's normal content scroller. */}
      <div aria-hidden="true" style={{ height: scrollTail ?? 0 }} />
    </>
  );
}
