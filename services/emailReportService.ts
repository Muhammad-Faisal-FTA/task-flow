import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { emailReportSettings, tasks, users } from "@/db/schema";
import { isServiceEnabled } from "@/services/accessControlService";
import { sendDailyReportEmail, type DailyReportEmailData } from "@/lib/mailer";
import { taskOccursOnDate } from "@/utils/repeatDate";

export interface EmailReportSettingsDTO {
  enabled: boolean;
  sendTime: string;
  timezone: string;
  lastSentDate: string | null;
}

function formatLocalDate(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function localTime(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("hour")}:${get("minute")}`;
}

function dateOnly(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

function taskMinutes(task: typeof tasks.$inferSelect): number {
  if (task.durationMinutes && task.durationMinutes > 0) return task.durationMinutes;
  if (task.startTime && task.endTime) {
    const toMinutes = (value: string) => {
      const [hour, minute] = value.split(":").map(Number);
      return hour * 60 + minute;
    };
    return Math.max(0, toMinutes(task.endTime) - toMinutes(task.startTime));
  }
  if (task.startTime || task.dueTime) return 60;
  return 0;
}

function motivation(date: string): { quote: string; story: string } {
  const stories = [
    {
      quote: "Success is the sum of small efforts, repeated day in and day out.",
      story: "The long-distance runner Eliud Kipchoge built his historic focus through repeatable training, one disciplined session at a time.",
    },
    {
      quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
      story: "James Clear popularized this system-first idea after studying the habits that let small, consistent improvements compound.",
    },
    {
      quote: "Great things are done by a series of small things brought together.",
      story: "When Vincent van Gogh faced difficult seasons, his progress came from returning to the easel and completing one canvas at a time.",
    },
  ];
  const dayNumber = Number(date.replaceAll("-", ""));
  return stories[dayNumber % stories.length];
}

export async function getEmailReportSettings(userId: string): Promise<EmailReportSettingsDTO> {
  const [settings] = await db.select().from(emailReportSettings).where(eq(emailReportSettings.userId, userId)).limit(1);
  return {
    enabled: settings?.enabled ?? true,
    sendTime: settings?.sendTime ?? "06:00",
    timezone: settings?.timezone ?? "Asia/Karachi",
    lastSentDate: settings?.lastSentDate ?? null,
  };
}

export async function updateEmailReportSettings(
  userId: string,
  input: { enabled: boolean; sendTime: string; timezone: string },
): Promise<EmailReportSettingsDTO> {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: input.timezone }).format();
  } catch {
    throw new Error("INVALID_TIMEZONE");
  }
  await db.insert(emailReportSettings).values({
    userId,
    enabled: input.enabled,
    sendTime: input.sendTime,
    timezone: input.timezone,
  }).onConflictDoUpdate({
    target: emailReportSettings.userId,
    set: {
      enabled: input.enabled,
      sendTime: input.sendTime,
      timezone: input.timezone,
      updatedAt: new Date(),
    },
  });
  return getEmailReportSettings(userId);
}

export async function sendEmailReportForUser(userId: string, markSent = false): Promise<{ sent: boolean; reason?: string }> {
  if (!(await isServiceEnabled("email"))) return { sent: false, reason: "EMAIL_SERVICE_DISABLED" };

  const [account] = await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
  if (!account) return { sent: false, reason: "USER_NOT_FOUND" };

  const settings = await getEmailReportSettings(userId);
  const now = new Date();
  const today = formatLocalDate(now, settings.timezone);
  const yesterday = shiftDate(today, -1);

  const activeTasks = await db.select().from(tasks).where(and(
    eq(tasks.userId, userId),
    eq(tasks.completed, false),
    isNull(tasks.deletedAt),
  ));

  const todayTasks = activeTasks.filter((task) => taskOccursOnDate(
    dateOnly(task.dueDate),
    task.repeat,
    task.repeatDays,
    dateOnly(task.repeatEndDate),
    today,
  ));
  const yesterdayTasks = activeTasks.filter((task) => taskOccursOnDate(
    dateOnly(task.dueDate),
    task.repeat,
    task.repeatDays,
    dateOnly(task.repeatEndDate),
    yesterday,
  ));
  const overdueTasks = activeTasks
    .filter((task) => Boolean(task.dueDate) && dateOnly(task.dueDate)! < today)
    .sort((a, b) => dateOnly(a.dueDate)!.localeCompare(dateOnly(b.dueDate)!));

  const priorityTotals = { A: 0, B: 0, C: 0 };
  const reportToday = todayTasks.map((task) => {
    const minutes = taskMinutes(task);
    if (task.priority === "A" || task.priority === "B" || task.priority === "C") priorityTotals[task.priority] += minutes;
    return {
      title: task.title,
      time: task.startTime ?? task.dueTime,
      priority: task.priority,
      minutes,
    };
  });

  const dailyMotivation = motivation(today);
  const report: DailyReportEmailData = {
    name: account.name,
    dateLabel: new Intl.DateTimeFormat("en-US", {
      timeZone: settings.timezone,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(now),
    todayTasks: reportToday,
    yesterdayTasks: yesterdayTasks.map((task) => ({
      title: task.title,
      time: task.startTime ?? task.dueTime,
      priority: task.priority,
    })),
    overdueTasks: overdueTasks.map((task) => ({
      title: task.title,
      dueDate: dateOnly(task.dueDate)!,
    })),
    priorityTotals,
    quote: dailyMotivation.quote,
    story: dailyMotivation.story,
  };

  await sendDailyReportEmail(account.email, report);
  if (markSent) {
    await db.update(emailReportSettings)
      .set({ lastSentDate: today, updatedAt: new Date() })
      .where(eq(emailReportSettings.userId, userId));
  }
  return { sent: true };
}

export async function sendDueEmailReports(): Promise<{ sent: number; skipped: number; failed: number }> {
  const now = new Date();
  const settingsRows = await db.select().from(emailReportSettings).where(eq(emailReportSettings.enabled, true));
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const settings of settingsRows) {
    const today = formatLocalDate(now, settings.timezone);
    const currentTime = localTime(now, settings.timezone);
    if (currentTime !== settings.sendTime || settings.lastSentDate === today) {
      skipped++;
      continue;
    }
    try {
      const result = await sendEmailReportForUser(settings.userId, true);
      if (result.sent) sent++;
      else skipped++;
    } catch (error) {
      failed++;
      console.error("[email-report] Delivery failed", {
        userId: settings.userId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { sent, skipped, failed };
}
