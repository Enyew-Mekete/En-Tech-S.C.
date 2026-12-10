import nodemailer from "nodemailer";
import crypto from "crypto";

export interface NotificationDispatchRecord {
  id: string;
  channel: "email" | "sms";
  recipient: string;
  sender: string;
  subject: string;
  messagePreview: string;
  status: "sent" | "logged_preview" | "failed";
  error?: string;
  createdAt: string;
}

const DEFAULT_SENDER_EMAIL = "enyewmekete65@gmail.com";
const DEFAULT_SENDER_PHONE = "+251943305937";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const user = (process.env.SMTP_USER || DEFAULT_SENDER_EMAIL).trim();
  const rawPass = (process.env.SMTP_PASS || "").trim();
  const host = (process.env.SMTP_HOST || (rawPass ? "smtp.gmail.com" : "")).trim();
  // Gmail App Passwords are often copied as 4x4 space-separated groups; strip internal spaces for Gmail SMTP
  const pass = host.toLowerCase().includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const from = (process.env.SMTP_FROM || user || DEFAULT_SENDER_EMAIL).trim();
  return { host, port, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

export function getSmtpDiagnostics() {
  const cfg = getSmtpConfig();
  const [local, domain] = cfg.user.split("@");
  const maskedUser = local && domain ? `${local.slice(0, 2)}***@${domain}` : cfg.user;
  const twilioConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER
  );
  return {
    configured: Boolean(cfg.host && cfg.user && cfg.pass),
    host: cfg.host || "Not configured",
    port: cfg.port,
    from: cfg.from,
    userMasked: maskedUser,
    smsGatewayConfigured: Boolean(process.env.SMS_WEBHOOK_URL || twilioConfigured),
    senderPhone: DEFAULT_SENDER_PHONE,
  };
}

function createTransporter(forceAllowSelfSigned = false) {
  const cfg = getSmtpConfig();
  // By default allow proxy/self-signed inspection chains in containerized runtimes unless strict verification is explicitly requested
  const rejectUnauthorized = forceAllowSelfSigned
    ? false
    : process.env.SMTP_TLS_REJECT_UNAUTHORIZED === "true";

  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    requireTLS: cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 15000,
    tls: {
      servername: cfg.host,
      rejectUnauthorized,
    },
  });
}

function isTlsCertChainError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || "")).toLowerCase();
  return (
    msg.includes("self-signed") ||
    msg.includes("self signed") ||
    msg.includes("certificate") ||
    msg.includes("unable_to_verify_leaf_signature") ||
    msg.includes("cert_")
  );
}

async function sendEmailRaw(to: string, subject: string, text: string, html: string): Promise<NotificationDispatchRecord> {
  const cfg = getSmtpConfig();
  const id = `notif_${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();

  if (!cfg.host || !cfg.user || !cfg.pass) {
    const missingReason = !cfg.pass
      ? "SMTP_PASS (Gmail App Password) is not configured in environment variables."
      : "SMTP_HOST or SMTP_USER is missing.";
    console.warn(`[EMAIL PREVIEW - NOT SENT] To: ${to} | Reason: ${missingReason}`);
    return {
      id,
      channel: "email",
      recipient: to,
      sender: cfg.from,
      subject,
      messagePreview: text,
      status: "logged_preview",
      error: missingReason,
      createdAt,
    };
  }

  try {
    try {
      const transporter = createTransporter(false);
      await transporter.sendMail({
        from: `"En-Tech S.C Portal" <${cfg.from}>`,
        to,
        subject,
        text,
        html,
      });
    } catch (firstErr) {
      if (isTlsCertChainError(firstErr)) {
        const retryTransporter = createTransporter(true);
        await retryTransporter.sendMail({
          from: `"En-Tech S.C Portal" <${cfg.from}>`,
          to,
          subject,
          text,
          html,
        });
      } else {
        throw firstErr;
      }
    }

    return {
      id,
      channel: "email",
      recipient: to,
      sender: cfg.from,
      subject,
      messagePreview: text,
      status: "sent",
      createdAt,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP delivery failed";
    console.error(`[EMAIL ERROR] Failed sending to ${to}:`, message);
    return {
      id,
      channel: "email",
      recipient: to,
      sender: cfg.from,
      subject,
      messagePreview: text,
      status: "failed",
      error: message,
      createdAt,
    };
  }
}

export async function sendTestEmail(toEmail: string): Promise<NotificationDispatchRecord> {
  const subject = "En-Tech S.C Portal - Live SMTP Connectivity Test";
  const text =
    `Hello,\n\n` +
    `This is a live SMTP verification email from the En-Tech S.C Enterprise Portal.\n` +
    `Sent via ${DEFAULT_SENDER_EMAIL} at ${new Date().toISOString()} UTC.\n`;
  const html = `
    <div style="font-family: sans-serif; color: #0C4D69; max-width: 520px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px;">
      <h2 style="margin-top: 0;">En-Tech S.C SMTP Verification Passed</h2>
      <p>Your portal's live Gmail/SMTP configuration is active and delivering real emails.</p>
      <p style="font-size: 12px; color: #64748b;">Verified UTC Timestamp: ${new Date().toISOString()}</p>
    </div>
  `;
  return sendEmailRaw(toEmail, subject, text, html);
}

async function sendSmsRaw(toPhone: string, message: string): Promise<NotificationDispatchRecord> {
  const id = `sms_${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  const smsWebhook = process.env.SMS_WEBHOOK_URL;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;

  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const formBody = new URLSearchParams({
        To: toPhone,
        From: twilioFrom,
        Body: message,
      });
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formBody.toString(),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(`Twilio API returned ${response.status}${errBody ? `: ${errBody.slice(0, 160)}` : ""}`);
      }
      return {
        id,
        channel: "sms",
        recipient: toPhone,
        sender: twilioFrom,
        subject: "SMS Dispatch",
        messagePreview: message,
        status: "sent",
        createdAt,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Twilio SMS delivery error";
      console.error(`[SMS ERROR] Failed sending via Twilio to ${toPhone}:`, errMsg);
      return {
        id,
        channel: "sms",
        recipient: toPhone,
        sender: twilioFrom,
        subject: "SMS Dispatch",
        messagePreview: message,
        status: "failed",
        error: errMsg,
        createdAt,
      };
    }
  }

  if (smsWebhook) {
    try {
      const response = await fetch(smsWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: DEFAULT_SENDER_PHONE,
          to: toPhone,
          message,
        }),
      });
      if (!response.ok) {
        throw new Error(`SMS gateway returned ${response.status}`);
      }
      return {
        id,
        channel: "sms",
        recipient: toPhone,
        sender: DEFAULT_SENDER_PHONE,
        subject: "SMS Dispatch",
        messagePreview: message,
        status: "sent",
        createdAt,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "SMS delivery error";
      console.error(`[SMS ERROR] Failed sending to ${toPhone}:`, errMsg);
      return {
        id,
        channel: "sms",
        recipient: toPhone,
        sender: DEFAULT_SENDER_PHONE,
        subject: "SMS Dispatch",
        messagePreview: message,
        status: "failed",
        error: errMsg,
        createdAt,
      };
    }
  }

  console.info(`[SMS PREVIEW] From: ${DEFAULT_SENDER_PHONE} -> To: ${toPhone} | Msg: ${message}`);
  return {
    id,
    channel: "sms",
    recipient: toPhone,
    sender: DEFAULT_SENDER_PHONE,
    subject: "SMS Dispatch",
    messagePreview: message,
    status: "logged_preview",
    error: "SMS_WEBHOOK_URL or TWILIO_* credentials not set in environment; logged in Audit/Dispatch log.",
    createdAt,
  };
}

export async function dispatchAccountCreatedNotifications(params: {
  toEmail: string;
  toPhone: string;
  fullName: string;
  username: string;
  tempPassword: string;
  roleName: string;
  otpEnabled: boolean;
  loginUrl?: string;
  isManual?: boolean;
}): Promise<NotificationDispatchRecord[]> {
  const loginLink = params.loginUrl || "https://entech-sc.local/?view=login";
  const passwordLabel = params.isManual ? "Assigned Password" : "Temporary Password";
  const subject = "En-Tech S.C Account Created - Login Credentials";
  const text =
    `Hello ${params.fullName},\n\n` +
    `Your En-Tech S.C portal account (${params.roleName}) has been created.\n` +
    `Username: ${params.username}\n` +
    `${passwordLabel}: ${params.tempPassword}\n` +
    `Portal Login Link: ${loginLink}\n` +
    `OTP Verification: ${params.otpEnabled ? "Enabled (Email & SMS)" : "Optional / Disabled"}\n\n` +
    `You will be prompted to set a strong personal password after your first login.\n\n` +
    `En-Tech S.C Administration (${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE})`;

  const html = `
    <div style="font-family: sans-serif; color: #0C4D69; max-width: 560px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px;">
      <h2 style="margin-top: 0;">Welcome to En-Tech S.C Portal</h2>
      <p>Hello <strong>${escapeHtml(params.fullName)}</strong>,</p>
      <p>An administrator has created your account with role <strong>${escapeHtml(params.roleName)}</strong>.</p>
      <div style="background: #f1f5f9; padding: 14px; border-radius: 8px; font-family: monospace; line-height: 1.7;">
        <div><strong>Username:</strong> ${escapeHtml(params.username)}</div>
        <div><strong>${escapeHtml(passwordLabel)}:</strong> ${escapeHtml(params.tempPassword)}</div>
        <div><strong>Portal Login Link:</strong> <a href="${escapeHtml(loginLink)}" style="color: #0284c7;">${escapeHtml(loginLink)}</a></div>
        <div><strong>OTP Login:</strong> ${params.otpEnabled ? "Enabled" : "Disabled"}</div>
      </div>
      <div style="margin-top: 16px;">
        <a href="${escapeHtml(loginLink)}" style="display: inline-block; background: #0C4D69; color: #ffffff; text-decoration: none; font-weight: bold; padding: 10px 18px; border-radius: 8px;">Sign In to En-Tech Portal</a>
      </div>
      <p style="margin-top: 16px;">On your first sign-in, please ensure your password meets all 5 security rules (8+ characters, uppercase, lowercase, number, and special character).</p>
      <p style="font-size: 12px; color: #64748b;">Sent from En-Tech S.C (${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE})</p>
    </div>
  `;

  const smsText = `En-Tech S.C: Account created for ${params.fullName}. Username: ${params.username} | Temp Password: ${params.tempPassword} | Login: ${loginLink} (${DEFAULT_SENDER_PHONE})`;

  const [emailLog, smsLog] = await Promise.all([
    sendEmailRaw(params.toEmail, subject, text, html),
    sendSmsRaw(params.toPhone, smsText),
  ]);

  return [emailLog, smsLog];
}

export async function dispatchOtpNotifications(params: {
  toEmail: string;
  toPhone: string;
  fullName: string;
  otpCode: string;
}): Promise<NotificationDispatchRecord[]> {
  const subject = "En-Tech S.C Login Verification Code (OTP)";
  const text =
    `Hello ${params.fullName},\n\n` +
    `Your En-Tech S.C one-time login verification code (OTP) is: ${params.otpCode}\n` +
    `This code expires in 10 minutes.\n\n` +
    `If you did not attempt to log in, please contact ${DEFAULT_SENDER_EMAIL} or ${DEFAULT_SENDER_PHONE}.`;

  const html = `
    <div style="font-family: sans-serif; color: #0C4D69; max-width: 520px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px;">
      <h2 style="margin-top: 0;">En-Tech S.C Verification Code</h2>
      <p>Hello <strong>${escapeHtml(params.fullName)}</strong>,</p>
      <p>Use the OTP below to complete your sign-in:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; background: #0C4D69; color: #ffffff; padding: 14px 20px; border-radius: 10px; text-align: center; font-family: monospace;">
        ${escapeHtml(params.otpCode)}
      </div>
      <p style="font-size: 12px; color: #64748b; margin-top: 16px;">Valid for 10 minutes. Sent from ${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE}</p>
    </div>
  `;

  const smsText = `En-Tech S.C OTP: ${params.otpCode} (valid 10 min). From ${DEFAULT_SENDER_PHONE}`;

  const [emailLog, smsLog] = await Promise.all([
    sendEmailRaw(params.toEmail, subject, text, html),
    sendSmsRaw(params.toPhone, smsText),
  ]);

  return [emailLog, smsLog];
}

export async function dispatchPasswordResetNotifications(params: {
  toEmail: string;
  toPhone: string;
  fullName: string;
  username: string;
  tempPassword: string;
  loginUrl?: string;
  isManual?: boolean;
}): Promise<NotificationDispatchRecord[]> {
  const loginLink = params.loginUrl || "https://entech-sc.local/?view=login";
  const pwKind = params.isManual ? "Assigned Password" : "Temporary Password (7-Char Mixed)";
  const subject = "En-Tech S.C Password Reset - Login Credentials";
  const text =
    `Hello ${params.fullName},\n\n` +
    `Your password has been reset. Use the credentials below to log in:\n` +
    `Username: ${params.username}\n` +
    `${pwKind}: ${params.tempPassword}\n` +
    `Portal Login Link: ${loginLink}\n\n` +
    `You will be forced to set a new strong password immediately upon login.\n` +
    `En-Tech S.C (${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE})`;

  const html = `
    <div style="font-family: sans-serif; color: #0C4D69; max-width: 540px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px;">
      <h2 style="margin-top: 0;">En-Tech S.C Password Reset</h2>
      <p>Hello <strong>${escapeHtml(params.fullName)}</strong>,</p>
      <p>A password reset was completed for your account:</p>
      <div style="background: #f1f5f9; padding: 14px; border-radius: 8px; font-family: monospace; line-height: 1.7;">
        <div><strong>Username:</strong> ${escapeHtml(params.username)}</div>
        <div><strong>${escapeHtml(pwKind)}:</strong> ${escapeHtml(params.tempPassword)}</div>
        <div><strong>Portal Login Link:</strong> <a href="${escapeHtml(loginLink)}" style="color: #0284c7;">${escapeHtml(loginLink)}</a></div>
      </div>
      <div style="margin-top: 16px;">
        <a href="${escapeHtml(loginLink)}" style="display: inline-block; background: #0C4D69; color: #ffffff; text-decoration: none; font-weight: bold; padding: 10px 18px; border-radius: 8px;">Open Login Portal</a>
      </div>
      <p style="margin-top: 16px;">When you sign in, you will be required to set a personal strong password (8+ chars, uppercase, lowercase, number, special character).</p>
      <p style="font-size: 12px; color: #64748b;">Sent from ${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE}</p>
    </div>
  `;

  const smsText = `En-Tech S.C Password Reset. Username: ${params.username} | Temp Password: ${params.tempPassword} | Login: ${loginLink} (${DEFAULT_SENDER_PHONE})`;

  const [emailLog, smsLog] = await Promise.all([
    sendEmailRaw(params.toEmail, subject, text, html),
    sendSmsRaw(params.toPhone, smsText),
  ]);

  return [emailLog, smsLog];
}

export async function dispatchVacancyApplicationConfirmation(params: {
  toEmail: string;
  toPhone: string;
  fullName: string;
  vacancyTitle: string;
  vacancyNumber: string;
  applicationId: string;
}): Promise<NotificationDispatchRecord[]> {
  const subject = `Application Received: ${params.vacancyTitle} (${params.vacancyNumber})`;
  const text =
    `Hello ${params.fullName},\n\n` +
    `Your online application for ${params.vacancyTitle} (${params.vacancyNumber}) has been received successfully.\n` +
    `Reference ID: ${params.applicationId}\n\n` +
    `Our HR team will review your CV and contact shortlisted candidates.\n` +
    `En-Tech S.C (${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE})`;

  const html = `
    <div style="font-family: sans-serif; color: #0C4D69; max-width: 540px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px;">
      <h2 style="margin-top: 0;">En-Tech S.C Application Received</h2>
      <p>Hello <strong>${escapeHtml(params.fullName)}</strong>,</p>
      <p>Thank you for applying online for <strong>${escapeHtml(params.vacancyTitle)}</strong> (${escapeHtml(params.vacancyNumber)}).</p>
      <div style="background: #f1f5f9; padding: 12px; border-radius: 8px; font-family: monospace;">
        <div><strong>Reference ID:</strong> ${escapeHtml(params.applicationId)}</div>
        <div><strong>Status:</strong> Pending HR Review</div>
      </div>
      <p style="font-size: 12px; color: #64748b; margin-top: 16px;">En-Tech S.C Recruitment (${DEFAULT_SENDER_EMAIL} | ${DEFAULT_SENDER_PHONE})</p>
    </div>
  `;

  const smsText = `En-Tech S.C: Application received for ${params.vacancyTitle} (${params.vacancyNumber}). Ref: ${params.applicationId}.`;

  const [emailLog, smsLog] = await Promise.all([
    sendEmailRaw(params.toEmail, subject, text, html),
    sendSmsRaw(params.toPhone, smsText),
  ]);

  return [emailLog, smsLog];
}
