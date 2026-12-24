// lib/mailer.ts
import nodemailer, { Transporter } from "nodemailer";

export interface MailerConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

export function resolveMailerConfig(env: Partial<NodeJS.ProcessEnv> = process.env): MailerConfig | null {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS: rawSmtpPass,
    SMTP_FROM,
  } = env;

  const SMTP_PASS = rawSmtpPass?.replace(/\s/g, "");
  const required = [
    ["SMTP_HOST", SMTP_HOST],
    ["SMTP_PORT", SMTP_PORT],
    ["SMTP_USER", SMTP_USER],
    ["SMTP_PASS", SMTP_PASS],
    ["SMTP_FROM", SMTP_FROM],
  ] as const;

  const missing = required.filter(([, value]) => !value).map(([name]) => name);

  if (missing.length > 0) {
    console.error("[mailer] Missing required env vars:", {
      missing,
    });
    return null;
  }

  return {
    host: SMTP_HOST!,
    port: Number(SMTP_PORT),
    user: SMTP_USER!,
    pass: SMTP_PASS!,
    from: SMTP_FROM!,
  };
}

const mailerConfig = resolveMailerConfig();

// ─── Singleton transporter ────────────────────────────────────────────────────
declare global {
  var _mailerTransporter: Transporter | undefined;
}

function getTransporter(): Transporter | null {
  if (!mailerConfig) {
    return null;
  }

  if (global._mailerTransporter) return global._mailerTransporter;

  global._mailerTransporter = nodemailer.createTransport({
    host: mailerConfig.host,
    port: mailerConfig.port,
    secure: mailerConfig.port === 465,
    auth: { user: mailerConfig.user, pass: mailerConfig.pass },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });

  return global._mailerTransporter;
}

// ─── Send helper ──────────────────────────────────────────────────────────────
interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

async function sendMail(options: MailOptions): Promise<void> {
  const transporter = getTransporter();

  if (!transporter || !mailerConfig) {
    console.error("[mailer] Mail delivery skipped because SMTP env vars are missing.", {
      recipient: options.to,
      subject: options.subject,
    });
    throw new Error("MAILER_NOT_CONFIGURED");
  }

  try {
    await transporter.sendMail({
      from: `"TaskFlow" <${mailerConfig.from}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } catch (error) {
    console.error("Email delivery failed", {
      code: error instanceof Error && "code" in error ? error.code : undefined,
      message: error instanceof Error ? error.message : String(error),
      recipient: options.to,
    });
    throw new Error("EMAIL_DELIVERY_FAILED");
  }
}

// ─── Base template ────────────────────────────────────────────────────────────
function baseTemplate(title: string, body: string): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>${title}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#071A2E;font-family:Roboto,Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#071A2E;padding:40px 16px;">
        <tr>
          <td align="center">
            <table width="100%" style="max-width:480px;background-color:#0D3A6B;border-radius:16px;overflow:hidden;">

              <!-- Header -->
              <tr>
                <td style="background-color:#0A2744;padding:28px 32px;border-bottom:1px solid #1565A8;">
                  <h1 style="margin:0;font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:-0.3px;">
                    TaskFlow
                  </h1>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:32px;">
                  ${body}
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:20px 32px;border-top:1px solid #1565A8;background-color:#0A2744;">
                  <p style="margin:0;font-size:12px;color:#90A4AE;text-align:center;">
                    This is an automated message from TaskFlow. Please do not reply to this email.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

// ─── CTA Button ───────────────────────────────────────────────────────────────
// ─── Verification email ───────────────────────────────────────────────────────
export async function sendVerificationEmail(
  to:    string,
  name:  string,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(name);
  const body = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#FFFFFF;font-weight:600;">
      Confirm your email address
    </h2>
    <p style="margin:0 0 20px;font-size:15px;color:#B0C4DE;line-height:1.6;">
      Hello ${safeName}, enter the verification code below to complete your TaskFlow registration.
    </p>
    <p style="margin:24px 0;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#29B6F6;">
      ${otp}
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#546E7A;">
      For your security, this code expires in <strong style="color:#B0C4DE;">10 minutes</strong>.
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#546E7A;line-height:1.5;">
      If you did not create a TaskFlow account, you can disregard this message.
    </p>
  `;

  await sendMail({
    to,
    subject: "Confirm your TaskFlow email address",
    html: baseTemplate("Confirm your email address - TaskFlow", body),
    text: `Hello ${name},\n\nEnter this verification code to complete your TaskFlow registration: ${otp}\n\nThe code expires in 10 minutes. If you did not create a TaskFlow account, you can disregard this message.\n\nTaskFlow Support`,
  });
}

// ─── Password reset email ─────────────────────────────────────────────────────
export async function sendPasswordResetEmail(
  to:    string,
  name:  string,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(name);

  const body = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#FFFFFF;font-weight:600;">
      Reset your password
    </h2>
    <p style="margin:0 0 20px;font-size:15px;color:#B0C4DE;line-height:1.6;">
      Hello ${safeName}, we received a request to reset the password for your TaskFlow account.
      Enter this code in TaskFlow to choose a new password.
    </p>
    <p style="margin:24px 0;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#29B6F6;">
      ${otp}
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#546E7A;">
      This code expires in <strong style="color:#B0C4DE;">10 minutes</strong>.
      If you did not request a password reset, you can disregard this message. Your password will not change unless the code is used.
    </p>
  `;

  await sendMail({
    to,
    subject: "Reset your TaskFlow password",
    html: baseTemplate("Reset your password - TaskFlow", body),
    text: `Hello ${name},\n\nWe received a request to reset the password for your TaskFlow account. Enter this code in TaskFlow to choose a new password: ${otp}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can disregard this message. Your password will not change unless the code is used.\n\nTaskFlow Support`,
  });
}

export interface DailyReportEmailData {
  name: string;
  dateLabel: string;
  todayTasks: Array<{ title: string; time: string | null; priority: "A" | "B" | "C" | "D"; minutes: number }>;
  yesterdayTasks: Array<{ title: string; time: string | null; priority: "A" | "B" | "C" | "D" }>;
  overdueTasks: Array<{ title: string; dueDate: string }>;
  priorityTotals: Record<"A" | "B" | "C", number>;
  quote: string;
  story: string;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export async function sendDailyReportEmail(to: string, report: DailyReportEmailData): Promise<void> {
  const safeName = escapeHtml(report.name);
  const taskRows = report.todayTasks.length
    ? report.todayTasks.map((task) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #1565A8;color:#FFFFFF;font-size:14px;">
          ${escapeHtml(task.title)}
          ${task.time ? `<div style="margin-top:3px;color:#90A4AE;font-size:12px;">${escapeHtml(task.time)}</div>` : ""}
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #1565A8;color:#29B6F6;font-size:13px;font-weight:700;">
          ${task.priority} · ${formatMinutes(task.minutes)}
        </td>
      </tr>`).join("")
    : `<tr><td style="padding:12px 0;color:#90A4AE;font-size:14px;">No tasks scheduled for today.</td></tr>`;

  const yesterdayRows = report.yesterdayTasks.length
    ? report.yesterdayTasks.map((task) => `<li style="margin:8px 0;color:#FFFFFF;">${escapeHtml(task.title)} <span style="color:#90A4AE;">(${task.priority})</span></li>`).join("")
    : `<li style="margin:8px 0;color:#90A4AE;">Yesterday is clear.</li>`;

  const overdueRows = report.overdueTasks.length
    ? report.overdueTasks.slice(0, 8).map((task) => `<li style="margin:8px 0;color:#FFFFFF;">${escapeHtml(task.title)} <span style="color:#FF6B6B;">(due ${escapeHtml(task.dueDate)})</span></li>`).join("")
    : `<li style="margin:8px 0;color:#90A4AE;">No pending overdue tasks.</li>`;

  const body = `
    <p style="margin:0 0 6px;color:#90A4AE;font-size:13px;">DAILY REPORT · ${escapeHtml(report.dateLabel)}</p>
    <h2 style="margin:0 0 16px;font-size:22px;color:#FFFFFF;">Good morning, ${safeName}</h2>

    <h3 style="margin:20px 0 8px;color:#29B6F6;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Today’s tasks</h3>
    <table width="100%" cellpadding="0" cellspacing="0">${taskRows}</table>

    <h3 style="margin:22px 0 8px;color:#29B6F6;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Required time by priority</h3>
    <p style="margin:0;color:#FFFFFF;font-size:15px;">
      A · ${formatMinutes(report.priorityTotals.A)}
      &nbsp;&nbsp; B · ${formatMinutes(report.priorityTotals.B)}
      &nbsp;&nbsp; C · ${formatMinutes(report.priorityTotals.C)}
    </p>

    <h3 style="margin:22px 0 8px;color:#29B6F6;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Remaining from yesterday</h3>
    <ul style="margin:0;padding-left:18px;">${yesterdayRows}</ul>

    <h3 style="margin:22px 0 8px;color:#FF6B6B;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Pending overdue</h3>
    <ul style="margin:0;padding-left:18px;">${overdueRows}</ul>

    <div style="margin-top:24px;padding:16px;border-radius:12px;background-color:#0A2744;border-left:3px solid #29B6F6;">
      <p style="margin:0 0 8px;color:#FFFFFF;font-size:15px;font-weight:700;">“${escapeHtml(report.quote)}”</p>
      <p style="margin:0;color:#B0C4DE;font-size:13px;line-height:1.6;">${escapeHtml(report.story)}</p>
    </div>
  `;

  await sendMail({
    to,
    subject: `Your TaskFlow daily report · ${report.dateLabel}`,
    html: baseTemplate(`Daily report · ${report.dateLabel} - TaskFlow`, body),
    text: `Good morning ${report.name},\n\nDaily report for ${report.dateLabel}\n\nToday's tasks:\n${report.todayTasks.map((task) => `- ${task.title} (${task.priority}, ${formatMinutes(task.minutes)}${task.time ? `, ${task.time}` : ""})`).join("\n") || "- No tasks scheduled"}\n\nPriority totals: A ${formatMinutes(report.priorityTotals.A)}; B ${formatMinutes(report.priorityTotals.B)}; C ${formatMinutes(report.priorityTotals.C)}\n\nRemaining from yesterday:\n${report.yesterdayTasks.map((task) => `- ${task.title}`).join("\n") || "- Yesterday is clear"}\n\nPending overdue:\n${report.overdueTasks.map((task) => `- ${task.title} (due ${task.dueDate})`).join("\n") || "- No pending overdue tasks"}\n\n"${report.quote}"\n${report.story}\n\nTaskFlow`,
  });
}
