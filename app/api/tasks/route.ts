/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/tasks/route.ts
// GET  /api/tasks  — get all tasks (grouped by status)
// POST /api/tasks  — create a new task

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withFeatureAuth } from "@/middlewares/authMiddleware";
import { withRateLimit, RATE_LIMIT_PRESETS } from "@/middlewares/rateLimit";
import { isValidObjectId } from "@/middlewares/validateObjectId";
import {
  getUserTasks,
  createTask,
  resolveTaskError,
} from "@/services/taskService";
import type { AccessTokenPayload } from "@/types/auth";

export const runtime = "nodejs";

function safeErrorDetails(error: unknown): Record<string, string> {
  if (!(error instanceof Error)) return { errorType: typeof error };

  const details: Record<string, string> = { errorName: error.name };
  if ("code" in error && typeof error.code === "string") {
    details.errorCode = error.code;
  }
  if (error.cause instanceof Error) {
    details.causeName = error.cause.name;
    if ("code" in error.cause && typeof error.cause.code === "string") {
      details.causeCode = error.cause.code;
    }
  }
  return details;
}

// ─── Validation schemas ───────────────────────────────────────────────────────
const repeatDaysSchema = z.array(z.number().int().min(0).max(6)).max(7).refine(
  (days) => new Set(days).size === days.length,
  "Weekdays must not be repeated",
);

const CreateTaskSchema = z.object({
  title: z
    .string()
    .min(1,   "Title is required")
    .max(10000, "Title must be at most 10,000 characters")
    .trim(),

  listId: z
    .string()
    .min(1, "listId is required")
    .refine(isValidObjectId, "Invalid listId format"),

  taskType: z.enum(["task", "event"]).optional().default("task"),
  meetingLink: z.string().url().max(2048).nullable().optional(),
  location: z.string().max(255).nullable().optional(),
  durationMinutes: z.number().int().min(1).max(1440).nullable().optional(),
  dueDate: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      "dueDate must be in YYYY-MM-DD format"
    )
    .nullable()
    .optional(),

  dueTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "dueTime must be in HH:MM format"
    )
    .nullable()
    .optional(),

  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  priority: z.enum(["A", "B", "C", "D"]).optional(),
  cdfTracking: z.boolean().optional(),

  repeat: z
    .enum(["none", "daily", "weekdays", "weekly", "monthly", "yearly", "custom"])
    .optional()
    .default("none"),
  repeatDays: repeatDaysSchema.optional(),
  repeatEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "repeatEndDate must be in YYYY-MM-DD format").nullable().optional(),
  closingSummary: z.string().max(2000, "Closing summary must be at most 2,000 characters").nullable().optional(),
  nextPlan: z.string().max(2000, "Next-plan summary must be at most 2,000 characters").nullable().optional(),

  links: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1).max(100),
    url: z.string().url(),
  })).optional(),
}).superRefine((task, context) => {
  if (task.repeat === "custom" && !task.repeatDays?.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["repeatDays"], message: "Select at least one weekday for a custom repeat." });
  }
  if (task.dueDate && task.repeatEndDate && task.repeatEndDate < task.dueDate) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["repeatEndDate"], message: "Repeat end date cannot be before the due date." });
  }
});

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
const getHandler = async (
  req:  NextRequest,
  _ctx: { params: Promise<Record<string, string>> },
  user: AccessTokenPayload
): Promise<NextResponse> => {
  try {
    const { searchParams } = req.nextUrl;

    // Parse query params
    const listId           = searchParams.get("listId")           ?? undefined;
    const search           = searchParams.get("search")           ?? undefined;
    const grouped          = searchParams.get("grouped")          !== "false";
    const includeCompleted = searchParams.get("includeCompleted") !== "false";

    // Validate listId if provided
    if (listId && !isValidObjectId(listId)) {
      return NextResponse.json(
        { error: "Invalid listId format." },
        { status: 400 }
      );
    }

    const tasks = await getUserTasks(user.userId, {
      listId,
      search,
      grouped,
      includeCompleted,
    });

    return NextResponse.json(
      { data: tasks },
      { status: 200 }
    );
  } catch (err) {
    const { status, message } = resolveTaskError(err);
    if (status >= 500) {
      console.error("[GET /api/tasks] Unexpected task query error:", safeErrorDetails(err));
    }
    return NextResponse.json({ error: message }, { status });
  }
};

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
const postHandler = async (
  req:  NextRequest,
  _ctx: { params: Promise<Record<string, string>> },
  user: AccessTokenPayload
): Promise<NextResponse> => {
  try {
    // 1. Parse body
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    // 2. Validate
    const parsed = CreateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:  "Validation failed.",
          fields: parsed.error.flatten().fieldErrors,
        },
        { status: 422 }
      );
    }

    // 3. Create
    const task = await createTask(user.userId, parsed.data);

    return NextResponse.json(
      { data: task },
      { status: 201 }
    );
  } catch (err) {
    const { status, message } = resolveTaskError(err);
    if (status >= 500) {
      console.error("[POST /api/tasks] Unexpected task creation error:", safeErrorDetails(err));
    }
    return NextResponse.json({ error: message }, { status });
  }
};

// ─── Export with middleware ───────────────────────────────────────────────────
export const GET  = withFeatureAuth("tasks", getHandler);

// Create the rate-limited and authenticated POST handler
const authenticatedPostHandler = withFeatureAuth("tasks", postHandler);
export const POST = withRateLimit(RATE_LIMIT_PRESETS.api, authenticatedPostHandler);
