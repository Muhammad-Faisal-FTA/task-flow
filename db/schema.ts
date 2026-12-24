import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import type { TaskLink, TaskShareSnapshot } from "@/types/task";

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const repeatEnum = pgEnum("repeat_frequency", ["none", "daily", "weekdays", "weekly", "monthly", "yearly", "custom"]);
export const taskTypeEnum = pgEnum("task_type", ["task", "event"]);
export const taskPriorityEnum = pgEnum("task_priority", ["A", "B", "C", "D"]);
export const taskShareStatusEnum = pgEnum("task_share_status", ["pending", "accepted", "declined"]);
export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const adminFeatures = ["tasks", "lists", "cdf", "notifications"] as const;
export const thirdPartyServices = ["email", "push"] as const;
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(), name: varchar("name", { length: 50 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(), password: text("password").notNull(),
  role: userRoleEnum("role").default("user").notNull(), isVerified: boolean("is_verified").default(false).notNull(), verificationOtpHash: text("verification_otp_hash"),
  verificationOtpExpiry: timestamp("verification_otp_expiry", { withTimezone: true }),
  resetPasswordOtpHash: text("reset_password_otp_hash"), resetPasswordOtpExpiry: timestamp("reset_password_otp_expiry", { withTimezone: true }), ...timestamps(),
}, (t) => [uniqueIndex("users_email_unique").on(sql`lower(${t.email})`)]);
export const userPermissions = pgTable("user_permissions", {
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  feature: varchar("feature", { length: 40 }).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("user_permissions_user_feature_unique").on(t.userId, t.feature)]);
export const platformSettings = pgTable("platform_settings", {
  service: varchar("service", { length: 40 }).primaryKey(),
  enabled: boolean("enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const taskLists = pgTable("task_lists", {
  id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 50 }).notNull(), color: varchar("color", { length: 7 }).default("#1E8BC3").notNull(),
  isDefault: boolean("is_default").default(false).notNull(), ...timestamps(),
}, (t) => [uniqueIndex("task_lists_user_name_unique").on(t.userId, t.name), uniqueIndex("task_lists_one_default").on(t.userId).where(sql`${t.isDefault} = true`), check("task_lists_color_check", sql`${t.color} ~ '^#[0-9A-Fa-f]{6}$'`)]);
export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  listId: uuid("list_id").references(() => taskLists.id, { onDelete: "restrict" }).notNull(), title: text("title").notNull(),
  taskType: taskTypeEnum("task_type").default("task").notNull(), meetingLink: text("meeting_link"), location: varchar("location", { length: 255 }), durationMinutes: integer("duration_minutes"),
  completed: boolean("completed").default(false).notNull(), completedAt: timestamp("completed_at", { withTimezone: true }), dueDate: date("due_date", { mode: "date" }),
  dueTime: varchar("due_time", { length: 5 }), startTime: varchar("start_time", { length: 5 }), endTime: varchar("end_time", { length: 5 }), repeat: repeatEnum("repeat").default("none").notNull(),
  repeatDays: integer("repeat_days").array().default(sql`'{}'::integer[]`).notNull(), repeatEndDate: date("repeat_end_date", { mode: "date" }),
  closingSummary: text("closing_summary"), nextPlan: text("next_plan"),
  reminderSentFor: date("reminder_sent_for", { mode: "date" }),
  priority: taskPriorityEnum("priority").default("C").notNull(), cdfTracking: boolean("cdf_tracking").default(false).notNull(), deletedAt: timestamp("deleted_at", { withTimezone: true }),
  links: jsonb("links").$type<TaskLink[]>().default([]).notNull(), ...timestamps(),
}, (t) => [index("tasks_user_due_idx").on(t.userId, t.dueDate), index("tasks_user_list_due_idx").on(t.userId, t.listId, t.dueDate), check("tasks_due_time_check", sql`${t.dueTime} is null or ${t.dueTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`)]);
export const taskShareAllowlist = pgTable("task_share_allowlist", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  allowedUserId: uuid("allowed_user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  ...timestamps(),
}, (t) => [
  uniqueIndex("task_share_allowlist_owner_allowed_unique").on(t.ownerId, t.allowedUserId),
  index("task_share_allowlist_allowed_owner_idx").on(t.allowedUserId, t.ownerId),
  check("task_share_allowlist_no_self_check", sql`${t.ownerId} <> ${t.allowedUserId}`),
]);
export const taskShares = pgTable("task_shares", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  recipientId: uuid("recipient_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  snapshot: jsonb("snapshot").$type<TaskShareSnapshot>().notNull(),
  status: taskShareStatusEnum("status").default("pending").notNull(),
  acceptedTaskId: uuid("accepted_task_id").references(() => tasks.id, { onDelete: "set null" }),
  ...timestamps(),
}, (t) => [
  uniqueIndex("task_shares_pending_task_recipient_unique").on(t.taskId, t.recipientId).where(sql`${t.status} = 'pending'`),
  index("task_shares_recipient_status_idx").on(t.recipientId, t.status, t.createdAt),
]);
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(), endpoint: text("endpoint").unique().notNull(),
  p256dh: text("p256dh").notNull(), auth: text("auth").notNull(), userAgent: text("user_agent"), ...timestamps(),
});
export const cdfSettings = pgTable("cdf_settings", { id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(), enabled: boolean("enabled").default(false).notNull(), ...timestamps() });
export const emailReportSettings = pgTable("email_report_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  sendTime: varchar("send_time", { length: 5 }).default("06:00").notNull(),
  timezone: varchar("timezone", { length: 80 }).default("Asia/Karachi").notNull(),
  lastSentDate: varchar("last_sent_date", { length: 10 }),
  ...timestamps(),
});
export const cdfEvents = pgTable("cdf_events", {
  id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(), taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }).notNull(),
  taskTitle: varchar("task_title", { length: 255 }).notNull(), listId: uuid("list_id").references(() => taskLists.id, { onDelete: "cascade" }).notNull(), repeat: repeatEnum("repeat").notNull(),
  repeatDays: integer("repeat_days").array().default(sql`'{}'::integer[]`).notNull(),
  dueDate: date("due_date", { mode: "date" }), dueTime: varchar("due_time", { length: 5 }), completedAt: timestamp("completed_at", { withTimezone: true }).notNull(), onTime: boolean("on_time").notNull(),
  lateByMs: integer("late_by_ms").default(0).notNull(), focusScore: integer("focus_score"), focusEnteredAt: timestamp("focus_entered_at", { withTimezone: true }), ...timestamps(),
}, (t) => [index("cdf_events_user_completed_idx").on(t.userId, t.completedAt)]);
export const cdfScores = pgTable("cdf_scores", {
  id: uuid("id").defaultRandom().primaryKey(), userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  consistencyScore: integer("consistency_score").default(0).notNull(), consistencyStreak: integer("consistency_streak").default(0).notNull(), longestStreak: integer("longest_streak").default(0).notNull(),
  totalExpected: integer("total_expected").default(0).notNull(), totalCompleted: integer("total_completed").default(0).notNull(), disciplineScore: integer("discipline_score").default(0).notNull(),
  onTimeCount: integer("on_time_count").default(0).notNull(), totalTimedTasks: integer("total_timed_tasks").default(0).notNull(), focusScore: integer("focus_score").default(0).notNull(),
  focusEntries: integer("focus_entries").default(0).notNull(), focusTotal: integer("focus_total").default(0).notNull(), windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  windowEnd: timestamp("window_end", { withTimezone: true }).notNull(), lastCalculatedAt: timestamp("last_calculated_at", { withTimezone: true }).notNull(), ...timestamps(),
});
