import { NextRequest, NextResponse } from "next/server";
import { sendDueEmailReports } from "@/services/emailReportService";

export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    return NextResponse.json({
      success: true,
      ...await sendDueEmailReports(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[email-report-cron]", error);
    return NextResponse.json({ error: "Failed to send email reports." }, { status: 500 });
  }
}
