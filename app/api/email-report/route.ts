import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/middlewares/authMiddleware";
import type { AccessTokenPayload } from "@/types/auth";
import {
  getEmailReportSettings,
  sendEmailReportForUser,
  updateEmailReportSettings,
} from "@/services/emailReportService";

export const runtime = "nodejs";

const getHandler = async (
  _req: NextRequest,
  _ctx: { params: Promise<Record<string, string>> },
  user: AccessTokenPayload,
): Promise<NextResponse> => {
  try {
    return NextResponse.json({ data: await getEmailReportSettings(user.userId) });
  } catch (error) {
    console.error("[email-report]", error);
    return NextResponse.json({ error: "Failed to load email report settings." }, { status: 500 });
  }
};

const UpdateSchema = z.object({
  enabled: z.boolean(),
  sendTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timezone: z.string().min(1).max(80),
}).strict();

const patchHandler = async (
  req: NextRequest,
  _ctx: { params: Promise<Record<string, string>> },
  user: AccessTokenPayload,
): Promise<NextResponse> => {
  try {
    const body = await req.json().catch(() => null);
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({
        error: "Validation failed.",
        fields: parsed.error.flatten().fieldErrors,
      }, { status: 422 });
    }
    return NextResponse.json({
      data: await updateEmailReportSettings(user.userId, parsed.data),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_TIMEZONE") {
      return NextResponse.json({
        error: "Validation failed.",
        fields: { timezone: ["Invalid IANA timezone."] },
      }, { status: 422 });
    }
    console.error("[email-report]", error);
    return NextResponse.json({ error: "Failed to save email report settings." }, { status: 500 });
  }
};

const postHandler = async (
  _req: NextRequest,
  _ctx: { params: Promise<Record<string, string>> },
  user: AccessTokenPayload,
): Promise<NextResponse> => {
  try {
    const result = await sendEmailReportForUser(user.userId);
    if (!result.sent) {
      return NextResponse.json({ error: "Email report could not be sent.", reason: result.reason }, { status: 422 });
    }
    return NextResponse.json({ data: { sent: true } });
  } catch (error) {
    console.error("[email-report] Manual delivery failed", error);
    const reason = error instanceof Error ? error.message : "UNKNOWN";
    if (reason === "MAILER_NOT_CONFIGURED" || reason === "EMAIL_DELIVERY_FAILED") {
      return NextResponse.json({
        error: "Email report could not be sent.",
        reason,
      }, { status: 503 });
    }
    return NextResponse.json({
      error: "Failed to send email report.",
      reason,
    }, { status: 500 });
  }
};

export const GET = withAuth(getHandler);
export const PATCH = withAuth(patchHandler);
export const POST = withAuth(postHandler);
