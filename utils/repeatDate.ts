import type { RepeatFrequency } from "@/types/task";

export function nextRepeatDate(
  date: Date,
  repeat: RepeatFrequency,
  repeatDays: number[] = [],
): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (repeat === "daily") return new Date(Date.UTC(year, month, day + 1));
  if (repeat === "weekdays") {
    const next = new Date(Date.UTC(year, month, day + 1));
    while (next.getUTCDay() === 0 || next.getUTCDay() === 6) {
      next.setUTCDate(next.getUTCDate() + 1);
    }
    return next;
  }
  if (repeat === "weekly") return new Date(Date.UTC(year, month, day + 7));
  if (repeat === "custom") {
    if (repeatDays.length === 0) {
      throw new Error("Custom repeat requires at least one selected weekday.");
    }

    const selectedDays = new Set(repeatDays);
    for (let offset = 1; offset <= 7; offset += 1) {
      const next = new Date(Date.UTC(year, month, day + offset));
      if (selectedDays.has(next.getUTCDay())) return next;
    }
  }
  if (repeat === "monthly") {
    const nextMonth = new Date(Date.UTC(year, month + 1, 1));
    const lastDay = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
    nextMonth.setUTCDate(Math.min(day, lastDay));
    return nextMonth;
  }
  if (repeat === "yearly") {
    const nextYear = new Date(Date.UTC(year + 1, month, 1));
    const lastDay = new Date(Date.UTC(year + 1, month + 1, 0)).getUTCDate();
    nextYear.setUTCDate(Math.min(day, lastDay));
    return nextYear;
  }

  return new Date(date);
}

export function taskOccursOnDate(
  dueDate: string | null,
  repeat: RepeatFrequency,
  repeatDays: number[] = [],
  repeatEndDate: string | null = null,
  targetDate: string,
): boolean {
  if (!dueDate) return false;

  const start = parseDateOnly(dueDate);
  const target = parseDateOnly(targetDate);
  if (!start || !target || target < start) return false;

  if (repeat === "none") return dueDate === targetDate;

  const end = repeatEndDate ? parseDateOnly(repeatEndDate) : null;
  if (end && target > end) return false;

  if (repeat === "daily") return true;
  if (repeat === "weekdays") {
    const weekday = target.getUTCDay();
    return weekday !== 0 && weekday !== 6;
  }
  if (repeat === "weekly") {
    const dayDifference = (target.getTime() - start.getTime()) / 86_400_000;
    return dayDifference % 7 === 0;
  }
  if (repeat === "custom") {
    return repeatDays.includes(target.getUTCDay());
  }
  if (repeat === "monthly") {
    return target.getUTCDate() === clampedMonthDay(target, start.getUTCDate());
  }
  if (repeat === "yearly") {
    return target.getUTCMonth() === start.getUTCMonth()
      && target.getUTCDate() === clampedYearDay(target, start.getUTCDate());
  }

  return false;
}

function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function clampedMonthDay(date: Date, originalDay: number): number {
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return Math.min(originalDay, lastDay);
}

function clampedYearDay(date: Date, originalDay: number): number {
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return Math.min(originalDay, lastDay);
}