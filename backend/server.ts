import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import * as dotenv from "dotenv";

dotenv.config();

import {
  hashPassword,
  verifyPassword,
  generateMixedTempPassword,
  validateStrongPassword,
  normalizeEthiopianPhone,
  generateOtpCode,
  hashOtp,
  verifyOtpHash,
  signToken,
  verifyToken,
  maskEmail,
  maskPhone,
  isSafeUrl,
  isStrictHttpUrl,
} from "./security.js";
import {
  isSmtpConfigured,
  getSmtpDiagnostics,
  sendTestEmail,
  dispatchAccountCreatedNotifications,
  dispatchOtpNotifications,
  dispatchPasswordResetNotifications,
  dispatchVacancyApplicationConfirmation,
} from "./notifications.js";
import {
  checkDatabaseHealth,
  getPublicBootstrapData,
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  hasAnySuperAdmin,
  listUsers,
  getUserById,
  getUserByUsernameOrEmail,
  createUser,
  updateUser,
  deleteUser,
  createOtpChallenge,
  getOtpChallenge,
  incrementOtpAttempts,
  deleteOtpChallenge,
  getHeroSlides,
  saveHeroSlides,
  getCoreServices,
  saveCoreServices,
  getPartners,
  savePartners,
  getManagement,
  saveManagement,
  getWhyChoose,
  saveWhyChoose,
  getCoreValues,
  saveCoreValues,
  getServices,
  saveServices,
  getDetailedServices,
  saveDetailedServices,
  getDeliveredProjects,
  saveDeliveredProjects,
  getVacancies,
  saveVacancies,
  createVacancyApplication,
  listVacancyApplications,
  updateVacancyApplicationStatus,
  deleteVacancyApplication,
  getNews,
  saveNews,
  getTheme,
  saveTheme,
  addSubscriber,
  listSubscribers,
  deleteSubscriber,
  createOrder,
  listOrders,
  updateOrderStatus,
  deleteOrder,
  createContactMessage,
  listContactMessages,
  updateContactStatus,
  deleteContactMessage,
  listSoftDeletedSummary,
  restoreSoftDeletedItem,
  permanentlyDeleteSoftDeletedItem,
  purgeAllSoftDeletedItems,
  addNotificationLogs,
  listNotificationLogs,
  addAuditLog,
  listAuditLogs,
  saveMediaAsset,
  getMediaAssetById,
} from "./db.js";
import {
  ALL_PERMISSIONS,
  ALL_PERMISSION_MODULES,
  ALL_PERMISSION_ACTIONS,
  PROJECT_CATEGORIES,
  PermissionModule,
  PermissionAction,
  PermissionKey,
  normalizePermissions,
  RoleRecord,
  UserRecord,
  HeroSlideRecord,
  AuditLogRecord,
  CoreServiceCard,
  PartnerRecord,
  ManagementMember,
  BenefitRecord,
  CoreValueRecord,
  ServiceCatalogItem,
  DetailedServiceSection,
  DeliveredProjectRecord,
  VacancyRecord,
  NewsPostRecord,
  ThemeSettingsRecord,
} from "./seedData.js";

interface AuthContext {
  user: UserRecord;
  role: RoleRecord;
}

interface AuthedRequest extends Request {
  auth?: AuthContext;
  authMethod?: "bearer" | "cookie";
  requestId?: string;
}

const SSO_COOKIE_NAME = "et_sso_session";
const SSO_SESSION_SECONDS = 60 * 60 * 8; // 8 hours persistent SSO

function sanitizeUser(user: UserRecord, role: RoleRecord | null) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    phone: user.phone,
    roleId: user.roleId,
    roleName: role?.name ?? "User",
    roleSlug: role?.slug ?? "user",
    permissions: role?.permissions ?? [],
    otpEnabled: user.otpEnabled,
    mustChangePassword: user.mustChangePassword,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isRequestHttps(req: Request): boolean {
  const forwardedProto = String(req.get("x-forwarded-proto") || "").split(",")[0].trim().toLowerCase();
  return req.secure || forwardedProto === "https";
}

function getAppBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const proto = isRequestHttps(req) ? "https" : "http";
  const host = String(req.get("host") || "localhost:3000").trim();
  return `${proto}://${host}`;
}

function getPortalLoginUrl(req: Request): string {
  return `${getAppBaseUrl(req)}/?view=login`;
}

function issueSsoCookie(req: Request, res: Response, token: string): void {
  const isHttps = isRequestHttps(req);
  const parts = [
    `${SSO_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${SSO_SESSION_SECONDS}`,
  ];
  if (isHttps) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSsoCookie(req: Request, res: Response): void {
  const isHttps = isRequestHttps(req);
  const parts = [`${SSO_COOKIE_NAME}=`, "Path=/", "HttpOnly", "Max-Age=0"];
  if (isHttps) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function extractSessionToken(req: Request): { token: string | null; method: "bearer" | "cookie" | null } {
  const bearer = extractBearer(req);
  if (bearer) return { token: bearer, method: "bearer" };
  const cookies = parseCookieHeader(req.headers.cookie);
  if (cookies[SSO_COOKIE_NAME]) {
    return { token: cookies[SSO_COOKIE_NAME], method: "cookie" };
  }
  return { token: null, method: null };
}

function verifySameOriginForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const host = String(req.get("host") || "").toLowerCase();
  const origin = req.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (host && originHost !== host) return false;
    } catch {
      return false;
    }
  }
  const hasCustomHeader = req.get("x-requested-with") === "XMLHttpRequest";
  const hasContentJson = String(req.get("content-type") || "").includes("application/json");
  return Boolean(origin || hasCustomHeader || hasContentJson);
}

function parseDeviceFromUserAgent(uaRaw?: string): string {
  const ua = uaRaw || "";
  if (!ua) return "Unknown Device";
  let browser = "Browser";
  if (/Edg\/(\d+)/i.test(ua)) browser = `Edge ${RegExp.$1}`;
  else if (/Chrome\/(\d+)/i.test(ua) && !/Chromium/i.test(ua)) browser = `Chrome ${RegExp.$1}`;
  else if (/Firefox\/(\d+)/i.test(ua)) browser = `Firefox ${RegExp.$1}`;
  else if (/Safari\/(\d+)/i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/curl\/([\d.]+)/i.test(ua)) browser = `curl/${RegExp.$1}`;
  else if (/node|undici|axios/i.test(ua)) browser = "Server/HTTP Client";

  let os = "Unknown OS";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10/11";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android\s*([\d.]*)/i.test(ua)) os = `Android${RegExp.$1 ? ` ${RegExp.$1}` : ""}`;
  else if (/iPhone|iPad|iOS/i.test(ua)) os = "iOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  const formFactor = /Mobile|Android|iPhone/i.test(ua) ? "Mobile" : "Desktop";
  return `${browser} • ${os} (${formFactor})`;
}

function extractRequestSource(req: Request): AuditLogRecord["source"] {
  const xff = String(req.get("x-forwarded-for") || "").split(",")[0].trim();
  const rawIp = xff || req.ip || req.socket.remoteAddress || "unknown";
  const ip = rawIp.replace(/^::ffff:/, "");
  const userAgent = String(req.get("user-agent") || "");
  return {
    ip,
    device: parseDeviceFromUserAgent(userAgent),
    host: String(req.get("host") || ""),
    origin: String(req.get("origin") || req.get("referer") || ""),
    userAgent: userAgent.slice(0, 220),
  };
}

async function recordAudit(
  req: AuthedRequest,
  params: {
    eventType: string;
    action: string;
    target: AuditLogRecord["target"];
    result: "success" | "failed";
    severity?: "info" | "warning" | "critical";
    reason?: string;
    relatedObjects?: Record<string, unknown>;
    actorOverride?: AuditLogRecord["actor"];
  }
): Promise<void> {
  try {
    const actor: AuditLogRecord["actor"] = params.actorOverride
      ? params.actorOverride
      : req.auth
      ? {
          userId: req.auth.user.id,
          username: req.auth.user.username,
          fullName: req.auth.user.fullName,
          roleName: req.auth.role.name,
          type: "user",
        }
      : {
          username: "anonymous",
          fullName: "Public Visitor",
          roleName: "Public",
          type: "visitor",
        };

    const eventId = `evt_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const entry: AuditLogRecord = {
      id: eventId,
      eventType: params.eventType,
      timestamp: new Date().toISOString(),
      actor,
      action: params.action,
      target: params.target,
      source: extractRequestSource(req),
      result: params.result,
      metadata: {
        eventId,
        severity: params.severity || (params.result === "failed" ? "warning" : "info"),
        requestId: req.requestId || `req_${crypto.randomUUID().slice(0, 12)}`,
        ...(params.reason ? { reason: params.reason } : {}),
        ...(params.relatedObjects ? { relatedObjects: params.relatedObjects } : {}),
      },
    };
    await addAuditLog(entry);
  } catch (err) {
    console.error("Audit log write failed:", err);
  }
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const { token, method } = extractSessionToken(req);
  if (!token || !method) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (method === "cookie" && !verifySameOriginForCookieMutation(req)) {
    await recordAudit(req, {
      eventType: "CSRF_BLOCKED",
      action: `Blocked cross-origin cookie mutation to ${req.path}`,
      target: { resourceType: "auth_session", label: req.path },
      result: "failed",
      severity: "critical",
      reason: "Origin verification failed",
    });
    res.status(403).json({ error: "Cross-origin state-changing request rejected." });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.purpose !== "session") {
    res.status(401).json({ error: "Invalid or expired session token" });
    return;
  }
  const user = await getUserById(payload.sub);
  if (!user || !user.isActive) {
    res.status(401).json({ error: "Account not active" });
    return;
  }
  if (user.mustChangePassword) {
    res.status(403).json({ error: "Password change required before accessing portal" });
    return;
  }
  const role = await getRoleById(user.roleId);
  if (!role) {
    res.status(403).json({ error: "Assigned role not found" });
    return;
  }
  req.auth = { user, role };
  req.authMethod = method;
  next();
}

function hasRolePermission(role: RoleRecord, module: PermissionModule, action: PermissionAction): boolean {
  if (role.slug === "super_admin") return true;
  const key = `${module}:${action}` as PermissionKey;
  return role.permissions.includes(key) || (role.permissions as string[]).includes(module);
}

function requirePermission(module: PermissionModule, action: PermissionAction) {
  return async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    const auth = req.auth;
    if (!auth) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (hasRolePermission(auth.role, module, action)) {
      next();
      return;
    }
    await recordAudit(req, {
      eventType: "PERMISSION_DENIED",
      action: `Denied ${module}:${action} on ${req.method} ${req.path}`,
      target: { resourceType: module, label: `${module}:${action}` },
      result: "failed",
      severity: "warning",
      reason: `Role '${auth.role.name}' lacks '${module}:${action}'`,
    });
    res.status(403).json({ error: `Permission denied: requires '${module}:${action}'` });
  };
}

export function createApp(): express.Express {
  const app = express();

  // Automatically forward rejected async route promises and sync throws to Express JSON error middleware
  const originalMethods = {
    get: app.get.bind(app),
    post: app.post.bind(app),
    put: app.put.bind(app),
    patch: app.patch.bind(app),
    delete: app.delete.bind(app),
  };
  for (const method of ["get", "post", "put", "patch", "delete"] as const) {
    (app as unknown as Record<string, (...args: unknown[]) => unknown>)[method] = (...args: unknown[]) => {
      if (method === "get" && args.length === 1) {
        return originalMethods.get(args[0] as string);
      }
      const wrapped = args.map((arg) => {
        if (typeof arg !== "function") return arg;
        if (arg.length === 4) return arg;
        return (req: Request, res: Response, next: NextFunction) => {
          try {
            const ret = (arg as (req: Request, res: Response, next: NextFunction) => unknown)(req, res, next);
            if (ret && typeof (ret as Promise<unknown>).catch === "function") {
              (ret as Promise<unknown>).catch(next);
            }
          } catch (syncErr) {
            next(syncErr);
          }
        };
      });
      return (originalMethods[method] as (...w: unknown[]) => unknown)(...wrapped);
    };
  }

  app.set("trust proxy", true);
  app.use(express.json({ limit: "10mb" }));
  app.use((req: AuthedRequest, _res, next) => {
    req.requestId = `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    next();
  });

  // ==========================================
  // PUBLIC API ROUTES
  // ==========================================

  app.get("/api/health", async (_req, res) => {
    try {
      const db = await checkDatabaseHealth();
      if (db.mode === "postgres" && db.connected) {
        res.json({
          status: "ok",
          service: "En-Tech S.C. API",
          database: "connected",
        });
        return;
      }
      if (db.mode === "file_fallback" && db.connected) {
        res.json({
          status: "ok",
          service: "En-Tech S.C. API",
          database: "local_fallback",
        });
        return;
      }
      res.status(503).json({
        status: "degraded",
        service: "En-Tech S.C. API",
        database: "not_configured",
        error: "DATABASE_URL is not configured for persistent PostgreSQL storage.",
      });
    } catch (err) {
      console.error("Health check database error:", err);
      res.status(503).json({
        status: "error",
        service: "En-Tech S.C. API",
        database: "disconnected",
        error: "Database connection failed.",
      });
    }
  });

  app.get("/api/content", async (_req, res) => {
    try {
      const data = await getPublicBootstrapData(false);
      res.json(data);
    } catch (err) {
      console.error("Failed loading public content:", err);
      res.status(500).json({ error: "Failed to load site content" });
    }
  });

  app.get("/api/media/:id", async (req, res) => {
    try {
      const id = String(req.params.id || "").trim();
      if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
        res.status(400).json({ error: "Invalid media identifier." });
        return;
      }
      const asset = await getMediaAssetById(id);
      if (!asset) {
        res.status(404).json({ error: "Media asset not found." });
        return;
      }
      const buf = Buffer.from(asset.dataBase64, "base64");
      res.setHeader("Content-Type", asset.mimeType);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(buf);
    } catch (err) {
      console.error("Media fetch error:", err);
      res.status(500).json({ error: "Failed to load media asset." });
    }
  });

  app.post("/api/subscribe", async (req: AuthedRequest, res) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: "Please provide a valid email address." });
        return;
      }
      const result = await addSubscriber(email);
      if (!result.ok) {
        await recordAudit(req, {
          eventType: "SUBSCRIBE",
          action: `Rejected duplicate newsletter subscription for ${email}`,
          target: { resourceType: "subscriber", label: email },
          result: "failed",
          severity: "info",
          reason: "Email already subscribed",
        });
        res.status(409).json({
          error: "This email is already subscribed. An email address can only subscribe once.",
          alreadySubscribed: true,
        });
        return;
      }
      await recordAudit(req, {
        eventType: "SUBSCRIBE",
        action: `Subscribed email ${email} to newsletter`,
        target: { resourceType: "subscriber", resourceId: result.subscriber.id, label: email },
        result: "success",
      });
      res.status(201).json({
        success: true,
        message: "Successfully subscribed! Thank you.",
        subscriber: result.subscriber,
      });
    } catch (err) {
      console.error("Subscription error:", err);
      res.status(500).json({ error: "Failed to process subscription." });
    }
  });

  app.post("/api/order", async (req: AuthedRequest, res) => {
    try {
      const fullName = String(req.body?.fullName || req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim();
      const phone = String(req.body?.phone || "").trim();
      const serviceId = String(req.body?.serviceId || "general").trim();
      const serviceTitle = String(req.body?.serviceTitle || req.body?.service || "Service Request").trim();
      const details = String(req.body?.details || "").trim();
      const preferredContact = String(req.body?.preferredContact || "both").trim();

      if (!fullName || !email) {
        res.status(400).json({ error: "Name and email are required." });
        return;
      }

      const order = await createOrder({
        fullName,
        email,
        phone,
        serviceId,
        serviceTitle,
        details,
        preferredContact,
      });
      await recordAudit(req, {
        eventType: "ORDER_CREATE",
        action: `Submitted service order for "${serviceTitle}" by ${fullName}`,
        target: { resourceType: "order", resourceId: order.id, label: `${serviceTitle} (${email})` },
        result: "success",
        actorOverride: { username: email, fullName, roleName: "Client", type: "visitor" },
      });
      res.status(201).json({
        success: true,
        message: "Order received successfully by En-Tech S.C.",
        order,
      });
    } catch (err) {
      console.error("Order creation failed:", err);
      res.status(500).json({ error: "Failed to submit order." });
    }
  });

  app.post("/api/contact", async (req: AuthedRequest, res) => {
    try {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim();
      const phone = String(req.body?.phone || "").trim();
      const message = String(req.body?.message || "").trim();

      if (!name || !email || !message) {
        res.status(400).json({ error: "Name, email, and message are required." });
        return;
      }

      const contact = await createContactMessage({ name, email, phone, message });
      await recordAudit(req, {
        eventType: "CONTACT_CREATE",
        action: `Submitted contact message from ${name}`,
        target: { resourceType: "contact", resourceId: contact.id, label: `${name} (${email})` },
        result: "success",
        actorOverride: { username: email, fullName: name, roleName: "Visitor", type: "visitor" },
      });
      res.status(201).json({
        success: true,
        message: "Message logged successfully.",
        contact,
      });
    } catch (err) {
      console.error("Contact submission failed:", err);
      res.status(500).json({ error: "Failed to submit contact inquiry." });
    }
  });

  app.post("/api/vacancies/:id/apply", async (req: AuthedRequest, res) => {
    try {
      const vacancyId = String(req.params.id || "").trim();
      const vacancies = await getVacancies();
      const vacancy = vacancies.find((v) => v.id === vacancyId && !v.deletedAt);
      if (!vacancy) {
        res.status(404).json({ error: "Vacancy not found." });
        return;
      }
      if (vacancy.applyIn === "In Person" || vacancy.vacancyType === "past") {
        res.status(400).json({ error: "This vacancy does not accept online portal applications." });
        return;
      }

      const fullName = String(req.body?.fullName || "").trim();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const rawPhone = String(req.body?.phone || "").trim();
      const agreedTerms = Boolean(req.body?.agreedTerms);
      const cvDataUrl = String(req.body?.cvDataUrl || "").trim();
      const rawFilename = String(req.body?.cvFilename || "cv.pdf").trim().slice(0, 140);

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: "Please enter your full name." });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: "Please enter a valid email address." });
        return;
      }
      const ethPhone = normalizeEthiopianPhone(rawPhone);
      const generalPhone = /^[+0-9][0-9\s()-]{6,19}$/.test(rawPhone) ? rawPhone : null;
      const phone = ethPhone || generalPhone;
      if (!phone) {
        res.status(400).json({ error: "Please enter a valid phone number (e.g. +251943305937 or 0943305937)." });
        return;
      }
      if (!agreedTerms) {
        res.status(400).json({ error: "You must agree to the Terms & Conditions before submitting." });
        return;
      }
      if (!cvDataUrl) {
        res.status(400).json({ error: "Please upload your CV (PDF, DOC, or DOCX)." });
        return;
      }

      const dataMatch = /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/i.exec(cvDataUrl);
      if (!dataMatch) {
        res.status(400).json({ error: "Invalid CV file encoding. Upload PDF, DOC, or DOCX." });
        return;
      }

      const declaredMime = dataMatch[1].toLowerCase();
      const base64Body = dataMatch[2];
      const buffer = Buffer.from(base64Body, "base64");
      if (buffer.length < 16 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: "CV file must be non-empty and under 5 MB." });
        return;
      }

      const cleanFilename = rawFilename.replace(/[^a-zA-Z0-9._-]/g, "_") || "cv.pdf";
      const ext = cleanFilename.split(".").pop()?.toLowerCase() || "";
      const isPdfMagic = buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
      const isDocMagic =
        buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0; // OLE2 .doc
      const isZipMagic = buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04; // OOXML .docx

      const validPdf = ext === "pdf" && isPdfMagic;
      const validDoc = ext === "doc" && isDocMagic;
      const validDocx = ext === "docx" && isZipMagic;

      if (!validPdf && !validDoc && !validDocx) {
        res.status(400).json({ error: "Invalid CV format. Only genuine PDF (.pdf), Word (.doc), or (.docx) files are accepted." });
        return;
      }

      const canonicalMime = validPdf
        ? "application/pdf"
        : validDoc
        ? "application/msword"
        : declaredMime.includes("wordprocessingml")
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      const asset = await saveMediaAsset({
        filename: cleanFilename,
        mimeType: canonicalMime,
        dataBase64: base64Body,
        sizeBytes: buffer.length,
        uploadedBy: email,
      });

      const application = await createVacancyApplication({
        vacancyId: vacancy.id,
        vacancyTitle: vacancy.title,
        vacancyNumber: vacancy.vacancyNumber,
        fullName,
        email,
        phone,
        cvAssetId: asset.id,
        cvFilename: cleanFilename,
        cvMimeType: canonicalMime,
        cvSizeBytes: buffer.length,
        agreedTerms: true,
      });

      dispatchVacancyApplicationConfirmation({
        toEmail: email,
        toPhone: phone,
        fullName,
        vacancyTitle: vacancy.title,
        vacancyNumber: vacancy.vacancyNumber,
        applicationId: application.id,
      })
        .then((logs) => addNotificationLogs(logs))
        .catch((err) => console.warn("Vacancy confirmation dispatch failed:", err));

      await recordAudit(req, {
        eventType: "VACANCY_APPLY",
        action: `Submitted online job application for "${vacancy.title}" (${vacancy.vacancyNumber}) by ${fullName}`,
        target: { resourceType: "vacancy_applications", resourceId: application.id, label: `${fullName} <${email}>` },
        result: "success",
        actorOverride: { username: email, fullName, roleName: "Applicant", type: "visitor" },
      });

      res.status(201).json({
        success: true,
        application,
        message: "Application Submitted Successfully!",
      });
    } catch (err) {
      console.error("Vacancy apply error:", err);
      res.status(500).json({ error: "Failed to submit online application." });
    }
  });

  // ==========================================
  // AUTHENTICATION, SSO SESSION, OTP & PASSWORD ROUTES
  // ==========================================

  app.get("/api/auth/status", async (_req, res) => {
    try {
      const hasAdmin = await hasAnySuperAdmin();
      res.json({
        needsInitialSetup: !hasAdmin,
        smtpConfigured: isSmtpConfigured(),
      });
    } catch (err) {
      console.error("Auth status error:", err);
      res.status(500).json({ error: "Failed to check authentication status" });
    }
  });

  // SSO session check & sliding cookie refresh so returning from Public Site keeps active session
  app.get("/api/auth/session", async (req: AuthedRequest, res) => {
    try {
      const { token } = extractSessionToken(req);
      if (!token) {
        res.json({ authenticated: false, user: null });
        return;
      }
      const payload = verifyToken(token);
      if (!payload || payload.purpose !== "session") {
        res.json({ authenticated: false, user: null });
        return;
      }
      const user = await getUserById(payload.sub);
      if (!user || !user.isActive || user.mustChangePassword) {
        res.json({ authenticated: false, user: null });
        return;
      }
      const role = await getRoleById(user.roleId);
      if (!role) {
        res.json({ authenticated: false, user: null });
        return;
      }

      // Refresh sliding SSO cookie for 8 hours
      const refreshedToken = signToken(
        {
          sub: user.id,
          username: user.username,
          roleId: user.roleId,
          purpose: "session",
        },
        SSO_SESSION_SECONDS
      );
      issueSsoCookie(req, res, refreshedToken);
      res.json({
        authenticated: true,
        token: refreshedToken,
        user: sanitizeUser(user, role),
      });
    } catch (err) {
      console.error("SSO session check error:", err);
      res.json({ authenticated: false, user: null });
    }
  });

  app.post("/api/auth/logout", async (req: AuthedRequest, res) => {
    const { token } = extractSessionToken(req);
    if (token) {
      const payload = verifyToken(token);
      if (payload?.sub) {
        const user = await getUserById(payload.sub);
        const role = user ? await getRoleById(user.roleId) : null;
        if (user) {
          await recordAudit(req, {
            eventType: "AUTH_LOGOUT",
            action: `Signed out from portal (@${user.username})`,
            target: { resourceType: "auth_session", resourceId: user.id, label: user.username },
            result: "success",
            actorOverride: {
              userId: user.id,
              username: user.username,
              fullName: user.fullName,
              roleName: role?.name ?? "User",
              type: "user",
            },
          });
        }
      }
    }
    clearSsoCookie(req, res);
    res.json({ success: true, message: "Signed out successfully." });
  });

  // One-time bootstrap for initial Super Admin when no Super Admin exists yet
  app.post("/api/auth/bootstrap-admin", async (req: AuthedRequest, res) => {
    try {
      const alreadyHasAdmin = await hasAnySuperAdmin();
      if (alreadyHasAdmin) {
        res.status(409).json({ error: "Super Admin already initialized. Please sign in." });
        return;
      }

      const fullName = String(req.body?.fullName || "").trim();
      const username = String(req.body?.username || "").trim().toLowerCase();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const rawPhone = String(req.body?.phone || "").trim();
      const password = String(req.body?.password || "");
      const otpEnabled = Boolean(req.body?.otpEnabled ?? false);

      if (!fullName || !username || !email || !rawPhone || !password) {
        res.status(400).json({ error: "All fields are required for Super Admin setup." });
        return;
      }
      if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
        res.status(400).json({ error: "Username must be 3-32 characters (letters, numbers, _, ., -)." });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: "Please provide a valid email address." });
        return;
      }
      const normalizedPhone = normalizeEthiopianPhone(rawPhone);
      if (!normalizedPhone) {
        res.status(400).json({ error: "Please provide a valid Ethiopian phone number (e.g. +251943305937 or 0943305937)." });
        return;
      }
      const pwCheck = validateStrongPassword(password);
      if (!pwCheck.valid) {
        res.status(400).json({
          error: "Password must be at least 8 characters with uppercase, lowercase, number, and special character.",
        });
        return;
      }

      const existing = await getUserByUsernameOrEmail(username) || (await getUserByUsernameOrEmail(email));
      if (existing) {
        res.status(409).json({ error: "Username or email already exists." });
        return;
      }

      const user = await createUser({
        fullName,
        username,
        email,
        phone: normalizedPhone,
        passwordHash: hashPassword(password),
        roleId: "role_super_admin",
        otpEnabled,
        mustChangePassword: false,
      });

      const role = await getRoleById(user.roleId);
      const token = signToken(
        {
          sub: user.id,
          username: user.username,
          roleId: user.roleId,
          purpose: "session",
        },
        SSO_SESSION_SECONDS
      );
      issueSsoCookie(req, res, token);

      await recordAudit(req, {
        eventType: "AUTH_BOOTSTRAP",
        action: `Initialized primary Super Admin account (@${user.username})`,
        target: { resourceType: "user", resourceId: user.id, label: user.email },
        result: "success",
        actorOverride: {
          userId: user.id,
          username: user.username,
          fullName: user.fullName,
          roleName: role?.name ?? "Super Admin",
          type: "user",
        },
      });

      res.status(201).json({
        status: "SUCCESS",
        message: "Super Admin account created and signed in successfully.",
        token,
        user: sanitizeUser(user, role),
      });
    } catch (err) {
      console.error("Bootstrap admin error:", err);
      res.status(500).json({ error: "Failed to initialize Super Admin." });
    }
  });

  app.post("/api/auth/login", async (req: AuthedRequest, res) => {
    try {
      const identifier = String(req.body?.username || req.body?.identifier || "").trim();
      const password = String(req.body?.password || "");

      if (!identifier || !password) {
        res.status(400).json({ error: "Username/email and password are required." });
        return;
      }

      const user = await getUserByUsernameOrEmail(identifier);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        await recordAudit(req, {
          eventType: "AUTH_LOGIN",
          action: `Failed login attempt for "${identifier}"`,
          target: { resourceType: "user", resourceId: user?.id, label: identifier },
          result: "failed",
          severity: "warning",
          reason: "Invalid credentials",
          actorOverride: {
            userId: user?.id,
            username: identifier,
            fullName: user?.fullName || identifier,
            roleName: "Unauthenticated",
            type: "visitor",
          },
        });
        res.status(401).json({ error: "Invalid username or password." });
        return;
      }

      const role = await getRoleById(user.roleId);
      const actorInfo = {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        roleName: role?.name ?? "User",
        type: "user" as const,
      };

      if (!user.isActive) {
        await recordAudit(req, {
          eventType: "AUTH_LOGIN",
          action: `Blocked login for deactivated account @${user.username}`,
          target: { resourceType: "user", resourceId: user.id, label: user.username },
          result: "failed",
          severity: "warning",
          reason: "Account deactivated",
          actorOverride: actorInfo,
        });
        res.status(403).json({ error: "This account has been deactivated. Contact Super Admin." });
        return;
      }

      const themeSettings = await getTheme();
      const otpMinutes = Math.min(60, Math.max(2, Number(themeSettings.otpExpiryMinutes || 10)));
      const requiresOtp = Boolean(user.otpEnabled || themeSettings.enforceOtpPolicy);

      // Step 2: Check if OTP is enabled for this user or globally enforced
      if (requiresOtp) {
        const challengeId = `otp_${crypto.randomUUID()}`;
        const otpCode = generateOtpCode();
        const expiresAt = new Date(Date.now() + otpMinutes * 60 * 1000).toISOString();

        await createOtpChallenge({
          id: challengeId,
          userId: user.id,
          otpHash: hashOtp(otpCode, challengeId),
          attempts: 0,
          expiresAt,
          createdAt: new Date().toISOString(),
        });

        const logs = await dispatchOtpNotifications({
          toEmail: user.email,
          toPhone: user.phone,
          fullName: user.fullName,
          otpCode,
        });
        await addNotificationLogs(logs);
        const emailLog = logs.find((l) => l.channel === "email");
        const emailDelivered = emailLog?.status === "sent";

        await recordAudit(req, {
          eventType: "AUTH_OTP_CHALLENGE",
          action: `Issued 6-digit OTP challenge for @${user.username} (email status: ${emailLog?.status || "unknown"})`,
          target: { resourceType: "auth_otp", resourceId: challengeId, label: user.email },
          result: emailDelivered ? "success" : "failed",
          severity: emailDelivered ? "info" : "warning",
          reason: emailLog?.error,
          actorOverride: actorInfo,
        });

        res.json({
          status: "OTP_REQUIRED",
          challengeId,
          maskedEmail: maskEmail(user.email),
          maskedPhone: maskPhone(user.phone),
          smtpConfigured: isSmtpConfigured(),
          emailDelivered,
          emailStatus: emailLog?.status || "logged_preview",
          emailError: emailLog?.error,
          message: emailDelivered
            ? "Valid credentials verified. Enter the 6-digit OTP sent to your email."
            : emailLog?.status === "failed"
            ? `Credentials verified, but email delivery failed (${emailLog.error || "SMTP error"}).`
            : "Credentials verified, but SMTP_PASS is not configured so live email delivery is unavailable.",
        });
        return;
      }

      // If OTP is disabled, check if user must change default/reset password
      if (user.mustChangePassword) {
        const changeToken = signToken(
          {
            sub: user.id,
            username: user.username,
            roleId: user.roleId,
            purpose: "force_password_change",
          },
          60 * 15
        );
        await recordAudit(req, {
          eventType: "AUTH_LOGIN_FORCE_PW",
          action: `Verified temporary password for @${user.username}; password change required`,
          target: { resourceType: "user", resourceId: user.id, label: user.username },
          result: "success",
          actorOverride: actorInfo,
        });
        res.json({
          status: "FORCE_PASSWORD_CHANGE",
          changeToken,
          user: sanitizeUser(user, role),
          message: "You must replace your temporary default password before accessing the system.",
        });
        return;
      }

      const token = signToken(
        {
          sub: user.id,
          username: user.username,
          roleId: user.roleId,
          purpose: "session",
        },
        SSO_SESSION_SECONDS
      );
      issueSsoCookie(req, res, token);

      await recordAudit(req, {
        eventType: "AUTH_LOGIN",
        action: `Signed in successfully (@${user.username})`,
        target: { resourceType: "auth_session", resourceId: user.id, label: `${user.fullName} (${role?.name ?? "User"})` },
        result: "success",
        actorOverride: actorInfo,
      });

      res.json({
        status: "SUCCESS",
        message: "Login successful!",
        token,
        user: sanitizeUser(user, role),
      });
    } catch (err) {
      console.error("Login error:", err);
      const errMsg = err instanceof Error ? err.message : String(err || "");
      const isPgErr = /ECONN|ETIMEDOUT|ENOTFOUND|PGSSL|SSL|password authentication|database .* does not exist|connection terminated|timeout exceeded/i.test(
        errMsg
      );
      res.status(500).json({
        error: isPgErr
          ? "Database connection failed during login. Verify DATABASE_URL and PGSSLMODE in environment settings."
          : "Login failed due to a server error.",
      });
    }
  });

  app.post("/api/auth/verify-otp", async (req: AuthedRequest, res) => {
    try {
      const challengeId = String(req.body?.challengeId || "").trim();
      const otp = String(req.body?.otp || "").trim();

      if (!challengeId || !otp) {
        res.status(400).json({ error: "Challenge ID and OTP code are required." });
        return;
      }

      const challenge = await getOtpChallenge(challengeId);
      if (!challenge) {
        res.status(400).json({ error: "OTP session expired or invalid. Please log in again." });
        return;
      }

      const user = await getUserById(challenge.userId);
      const role = user ? await getRoleById(user.roleId) : null;
      const actorInfo = user
        ? {
            userId: user.id,
            username: user.username,
            fullName: user.fullName,
            roleName: role?.name ?? "User",
            type: "user" as const,
          }
        : undefined;

      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        await deleteOtpChallenge(challengeId);
        await recordAudit(req, {
          eventType: "AUTH_OTP_VERIFY",
          action: `Expired OTP attempt for @${user?.username || "unknown"}`,
          target: { resourceType: "auth_otp", resourceId: challengeId, label: user?.username || challengeId },
          result: "failed",
          severity: "warning",
          reason: "OTP expired",
          actorOverride: actorInfo,
        });
        res.status(400).json({ error: "OTP has expired. Please log in again." });
        return;
      }

      if (challenge.attempts >= 5) {
        await deleteOtpChallenge(challengeId);
        await recordAudit(req, {
          eventType: "AUTH_OTP_VERIFY",
          action: `OTP attempt limit exceeded for @${user?.username || "unknown"}`,
          target: { resourceType: "auth_otp", resourceId: challengeId, label: user?.username || challengeId },
          result: "failed",
          severity: "critical",
          reason: "Too many failed OTP attempts",
          actorOverride: actorInfo,
        });
        res.status(429).json({ error: "Too many failed OTP attempts. Please log in again." });
        return;
      }

      if (!verifyOtpHash(otp, challengeId, challenge.otpHash)) {
        await incrementOtpAttempts(challengeId);
        await recordAudit(req, {
          eventType: "AUTH_OTP_VERIFY",
          action: `Invalid OTP entered for @${user?.username || "unknown"}`,
          target: { resourceType: "auth_otp", resourceId: challengeId, label: user?.username || challengeId },
          result: "failed",
          severity: "warning",
          reason: "OTP mismatch",
          actorOverride: actorInfo,
        });
        res.status(401).json({ error: "Invalid OTP code. Check your email or phone SMS and try again." });
        return;
      }

      await deleteOtpChallenge(challengeId);

      if (!user || !user.isActive) {
        res.status(401).json({ error: "Account not active." });
        return;
      }

      if (user.mustChangePassword) {
        const changeToken = signToken(
          {
            sub: user.id,
            username: user.username,
            roleId: user.roleId,
            purpose: "force_password_change",
          },
          60 * 15
        );
        await recordAudit(req, {
          eventType: "AUTH_OTP_VERIFY",
          action: `Verified OTP for @${user.username}; password change required`,
          target: { resourceType: "auth_otp", resourceId: challengeId, label: user.username },
          result: "success",
          actorOverride: actorInfo,
        });
        res.json({
          status: "FORCE_PASSWORD_CHANGE",
          changeToken,
          user: sanitizeUser(user, role),
          message: "OTP verified! Please change your default temporary password to continue.",
        });
        return;
      }

      const token = signToken(
        {
          sub: user.id,
          username: user.username,
          roleId: user.roleId,
          purpose: "session",
        },
        SSO_SESSION_SECONDS
      );
      issueSsoCookie(req, res, token);

      await recordAudit(req, {
        eventType: "AUTH_OTP_VERIFY",
        action: `OTP verified and signed in (@${user.username})`,
        target: { resourceType: "auth_session", resourceId: user.id, label: user.username },
        result: "success",
        actorOverride: actorInfo,
      });

      res.json({
        status: "SUCCESS",
        message: "OTP verified! Login successful.",
        token,
        user: sanitizeUser(user, role),
      });
    } catch (err) {
      console.error("OTP verification error:", err);
      res.status(500).json({ error: "Failed to verify OTP." });
    }
  });

  app.post("/api/auth/resend-otp", async (req: AuthedRequest, res) => {
    try {
      const challengeId = String(req.body?.challengeId || "").trim();
      if (!challengeId) {
        res.status(400).json({ error: "Challenge ID is required." });
        return;
      }
      const existing = await getOtpChallenge(challengeId);
      if (!existing) {
        res.status(400).json({ error: "OTP session expired. Please sign in again." });
        return;
      }
      const user = await getUserById(existing.userId);
      if (!user || !user.isActive) {
        res.status(401).json({ error: "Account not active." });
        return;
      }

      const themeSettings = await getTheme();
      const otpMinutes = Math.min(60, Math.max(2, Number(themeSettings.otpExpiryMinutes || 10)));
      const newChallengeId = `otp_${crypto.randomUUID()}`;
      const otpCode = generateOtpCode();
      const expiresAt = new Date(Date.now() + otpMinutes * 60 * 1000).toISOString();

      await createOtpChallenge({
        id: newChallengeId,
        userId: user.id,
        otpHash: hashOtp(otpCode, newChallengeId),
        attempts: 0,
        expiresAt,
        createdAt: new Date().toISOString(),
      });

      const logs = await dispatchOtpNotifications({
        toEmail: user.email,
        toPhone: user.phone,
        fullName: user.fullName,
        otpCode,
      });
      await addNotificationLogs(logs);
      const emailLog = logs.find((l) => l.channel === "email");
      const emailDelivered = emailLog?.status === "sent";

      await recordAudit(req, {
        eventType: "AUTH_OTP_RESEND",
        action: `Resent OTP for @${user.username} (email status: ${emailLog?.status || "unknown"})`,
        target: { resourceType: "auth_otp", resourceId: newChallengeId, label: user.email },
        result: emailDelivered ? "success" : "failed",
        reason: emailLog?.error,
        actorOverride: { userId: user.id, username: user.username, fullName: user.fullName, roleName: "User", type: "user" },
      });

      res.json({
        challengeId: newChallengeId,
        maskedEmail: maskEmail(user.email),
        maskedPhone: maskPhone(user.phone),
        emailDelivered,
        emailStatus: emailLog?.status,
        message: emailDelivered
          ? "A new OTP has been sent to your email."
          : emailLog?.status === "failed"
          ? `OTP regenerated, but email sending failed: ${emailLog.error || "SMTP error"}`
          : "OTP regenerated in preview mode (SMTP_PASS not configured).",
      });
    } catch (err) {
      console.error("Resend OTP error:", err);
      res.status(500).json({ error: "Failed to resend OTP." });
    }
  });

  // Self-service password reset: generates 7-char mixed password and sends via Email & SMS with Portal Login Link
  app.post("/api/auth/forgot-password", async (req: AuthedRequest, res) => {
    try {
      const identifier = String(req.body?.identifier || "").trim();
      if (!identifier) {
        res.status(400).json({ error: "Please enter your username or email address." });
        return;
      }

      const user = await getUserByUsernameOrEmail(identifier);
      const loginUrl = getPortalLoginUrl(req);
      let emailStatus: string | undefined;
      let emailError: string | undefined;
      let smsStatus: string | undefined;
      if (user && user.isActive) {
        const tempPassword = generateMixedTempPassword(7);
        await updateUser(user.id, {
          passwordHash: hashPassword(tempPassword),
          mustChangePassword: true,
        });

        const logs = await dispatchPasswordResetNotifications({
          toEmail: user.email,
          toPhone: user.phone,
          fullName: user.fullName,
          username: user.username,
          tempPassword,
          loginUrl,
        });
        await addNotificationLogs(logs);
        const emailLog = logs.find((l) => l.channel === "email");
        const smsLog = logs.find((l) => l.channel === "sms");
        emailStatus = emailLog?.status;
        emailError = emailLog?.error;
        smsStatus = smsLog?.status;

        await recordAudit(req, {
          eventType: "PASSWORD_RESET_SELF",
          action: `Self-service temporary password generated for @${user.username} (email: ${emailStatus || "unknown"}, sms: ${smsStatus || "unknown"})`,
          target: { resourceType: "user", resourceId: user.id, label: user.email },
          result: emailStatus === "sent" || smsStatus === "sent" ? "success" : "failed",
          severity: "warning",
          reason: emailError,
          actorOverride: { userId: user.id, username: user.username, fullName: user.fullName, roleName: "User", type: "user" },
        });
      } else {
        await recordAudit(req, {
          eventType: "PASSWORD_RESET_SELF",
          action: `Password reset requested for unknown/inactive identifier "${identifier}"`,
          target: { resourceType: "user", label: identifier },
          result: "failed",
          severity: "info",
          reason: "Account not found or inactive",
        });
      }

      if (user && user.isActive && emailStatus !== "sent" && smsStatus !== "sent") {
        res.status(503).json({
          error:
            emailStatus === "failed"
              ? `Temporary password was generated, but email delivery failed (${emailError || "SMTP error"}). Contact Super Admin to reset or configure SMTP_PASS.`
              : "SMTP email delivery is not configured yet (missing SMTP_PASS). Please contact your Super Admin for a manual password reset.",
        });
        return;
      }

      res.json({
        success: true,
        loginUrl,
        emailDelivered: emailStatus === "sent",
        smsDelivered: smsStatus === "sent",
        message:
          "If a matching active account exists, a 7-character temporary password and portal login link have been sent to its registered email" +
          (smsStatus === "sent" ? " and SMS phone number" : "") +
          ". You will be required to set a strong password upon login.",
      });
    } catch (err) {
      console.error("Forgot password error:", err);
      res.status(500).json({ error: "Failed to process password reset." });
    }
  });

  app.post("/api/auth/change-password", async (req: AuthedRequest, res) => {
    try {
      const { token, method } = extractSessionToken(req);
      if (!token) {
        res.status(401).json({ error: "Authorization token required." });
        return;
      }
      if (method === "cookie" && !verifySameOriginForCookieMutation(req)) {
        res.status(403).json({ error: "Cross-origin password change rejected." });
        return;
      }
      const payload = verifyToken(token);
      if (!payload || (payload.purpose !== "force_password_change" && payload.purpose !== "session")) {
        res.status(401).json({ error: "Invalid or expired password change token." });
        return;
      }

      const newPassword = String(req.body?.newPassword || "");
      const currentPassword = req.body?.currentPassword ? String(req.body.currentPassword) : undefined;

      const user = await getUserById(payload.sub);
      if (!user || !user.isActive) {
        res.status(401).json({ error: "Account not found or inactive." });
        return;
      }
      const role = await getRoleById(user.roleId);
      const actorInfo = {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        roleName: role?.name ?? "User",
        type: "user" as const,
      };

      // If initiated from an active session (not forced), verify currentPassword
      if (payload.purpose === "session" && !user.mustChangePassword) {
        if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
          await recordAudit(req, {
            eventType: "PASSWORD_CHANGE",
            action: `Failed password change for @${user.username} (wrong current password)`,
            target: { resourceType: "user", resourceId: user.id, label: user.username },
            result: "failed",
            severity: "warning",
            reason: "Current password mismatch",
            actorOverride: actorInfo,
          });
          res.status(401).json({ error: "Current password is incorrect." });
          return;
        }
      }

      const strength = validateStrongPassword(newPassword);
      if (!strength.valid) {
        res.status(400).json({
          error:
            "New password must be at least 8 characters and include at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.",
        });
        return;
      }

      if (verifyPassword(newPassword, user.passwordHash)) {
        res.status(400).json({ error: "New password cannot be the same as your temporary/current password." });
        return;
      }

      const updated = await updateUser(user.id, {
        passwordHash: hashPassword(newPassword),
        mustChangePassword: false,
      });

      const sessionToken = signToken(
        {
          sub: user.id,
          username: user.username,
          roleId: user.roleId,
          purpose: "session",
        },
        SSO_SESSION_SECONDS
      );
      issueSsoCookie(req, res, sessionToken);

      await recordAudit(req, {
        eventType: "PASSWORD_CHANGE",
        action: `Changed password successfully (@${user.username})`,
        target: { resourceType: "user", resourceId: user.id, label: user.username },
        result: "success",
        actorOverride: actorInfo,
      });

      res.json({
        status: "SUCCESS",
        message: "Password updated successfully! Login complete.",
        token: sessionToken,
        user: sanitizeUser(updated ?? user, role),
      });
    } catch (err) {
      console.error("Change password error:", err);
      res.status(500).json({ error: "Failed to change password." });
    }
  });

  app.get("/api/auth/me", requireAuth, (req: AuthedRequest, res) => {
    const auth = req.auth!;
    res.json({ user: sanitizeUser(auth.user, auth.role) });
  });

  // ==========================================
  // PROTECTED ADMIN OVERVIEW & CONTENT ROUTES
  // ==========================================

  app.get("/api/admin/bootstrap", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const canViewDraftNews = hasRolePermission(req.auth!.role, "news", "view");
      const data = await getPublicBootstrapData(canViewDraftNews);
      res.json(data);
    } catch (err) {
      console.error("Admin bootstrap error:", err);
      res.status(500).json({ error: "Failed to load admin content." });
    }
  });

  // --- Users & Roles Management ---

  app.get("/api/admin/roles", requireAuth, requirePermission("users_roles", "view"), async (_req, res) => {
    const roles = await listRoles();
    res.json({
      roles,
      allPermissions: ALL_PERMISSIONS,
      modules: ALL_PERMISSION_MODULES,
      actions: ALL_PERMISSION_ACTIONS,
    });
  });

  app.post("/api/admin/roles", requireAuth, requirePermission("users_roles", "create"), async (req: AuthedRequest, res) => {
    try {
      const name = String(req.body?.name || "").trim();
      const description = String(req.body?.description || "").trim();
      const permissions = normalizePermissions(req.body?.permissions);

      if (!name) {
        res.status(400).json({ error: "Role name is required." });
        return;
      }
      const role = await createRole({ name, description, permissions });
      await recordAudit(req, {
        eventType: "ROLE_CREATE",
        action: `Created role "${role.name}" with ${role.permissions.length} permissions`,
        target: { resourceType: "role", resourceId: role.id, label: role.name },
        result: "success",
      });
      res.status(201).json({ role, message: `Role "${role.name}" created successfully.` });
    } catch (err) {
      console.error("Create role error:", err);
      res.status(500).json({ error: "Failed to create role." });
    }
  });

  app.put("/api/admin/roles/:id", requireAuth, requirePermission("users_roles", "edit"), async (req: AuthedRequest, res) => {
    try {
      const id = String(req.params.id);
      const existing = await getRoleById(id);
      if (!existing) {
        res.status(404).json({ error: "Role not found." });
        return;
      }
      const permissions =
        existing.slug === "super_admin"
          ? [...ALL_PERMISSIONS]
          : req.body?.permissions !== undefined
          ? normalizePermissions(req.body.permissions)
          : existing.permissions;

      const updated = await updateRole(id, {
        name: req.body?.name,
        description: req.body?.description,
        permissions,
      });
      await recordAudit(req, {
        eventType: "ROLE_UPDATE",
        action: `Updated role "${updated?.name}" (${permissions.length} permissions)`,
        target: { resourceType: "role", resourceId: id, label: updated?.name || existing.name },
        result: "success",
      });
      res.json({ role: updated, message: `Role "${updated?.name}" updated.` });
    } catch (err) {
      console.error("Update role error:", err);
      res.status(500).json({ error: "Failed to update role." });
    }
  });

  app.delete("/api/admin/roles/:id", requireAuth, requirePermission("users_roles", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const existing = await getRoleById(id);
    const result = await deleteRole(id);
    if (!result.deleted) {
      await recordAudit(req, {
        eventType: "ROLE_DELETE",
        action: `Failed to delete role "${existing?.name || id}"`,
        target: { resourceType: "role", resourceId: id, label: existing?.name || id },
        result: "failed",
        reason: result.reason,
      });
      res.status(400).json({ error: result.reason });
      return;
    }
    await recordAudit(req, {
      eventType: "ROLE_DELETE",
      action: `Soft-deleted role "${existing?.name || id}"`,
      target: { resourceType: "role", resourceId: id, label: existing?.name || id },
      result: "success",
    });
    res.json({ success: true, message: "Role moved to archive (soft-deleted)." });
  });

  app.get("/api/admin/users", requireAuth, requirePermission("users_roles", "view"), async (_req, res) => {
    const [users, roles] = await Promise.all([listUsers(), listRoles()]);
    const roleMap = new Map(roles.map((r) => [r.id, r]));
    res.json({
      users: users.map((u) => sanitizeUser(u, roleMap.get(u.roleId) ?? null)),
    });
  });

  app.post("/api/admin/users", requireAuth, requirePermission("users_roles", "create"), async (req: AuthedRequest, res) => {
    try {
      const fullName = String(req.body?.fullName || "").trim();
      const username = String(req.body?.username || "").trim().toLowerCase();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const rawPhone = String(req.body?.phone || "").trim();
      const roleId = String(req.body?.roleId || "role_editor").trim();
      const otpEnabled = Boolean(req.body?.otpEnabled ?? true);
      const passwordMode = req.body?.passwordMode === "manual" ? "manual" : "auto";
      const manualPassword = String(req.body?.manualPassword || "");

      if (!fullName || !username || !email || !rawPhone) {
        res.status(400).json({ error: "Full name, username, email, and Ethiopian phone number are required." });
        return;
      }
      if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
        res.status(400).json({ error: "Username must be 3-32 characters (letters, numbers, _, ., -)." });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: "Invalid email address." });
        return;
      }
      const normalizedPhone = normalizeEthiopianPhone(rawPhone);
      if (!normalizedPhone) {
        res.status(400).json({ error: "Invalid Ethiopian phone number. Use +2519xxxxxxxx or 09xxxxxxxx." });
        return;
      }

      if (passwordMode === "manual") {
        const pwCheck = validateStrongPassword(manualPassword);
        if (!pwCheck.valid) {
          res.status(400).json({
            error: "Manual password must be 8+ characters with uppercase, lowercase, number, and special character.",
          });
          return;
        }
      }

      const role = await getRoleById(roleId);
      if (!role) {
        res.status(400).json({ error: "Selected role does not exist." });
        return;
      }

      if (await getUserByUsernameOrEmail(username, true)) {
        res.status(409).json({ error: "A user with that username already exists." });
        return;
      }
      if (await getUserByUsernameOrEmail(email, true)) {
        res.status(409).json({ error: "A user with that email already exists." });
        return;
      }

      const tempPassword = passwordMode === "manual" ? manualPassword : generateMixedTempPassword(7);
      const mustChangePassword =
        req.body?.mustChangePassword !== undefined
          ? Boolean(req.body.mustChangePassword)
          : passwordMode !== "manual";
      const loginUrl = getPortalLoginUrl(req);

      const user = await createUser({
        fullName,
        username,
        email,
        phone: normalizedPhone,
        passwordHash: hashPassword(tempPassword),
        roleId: role.id,
        otpEnabled,
        mustChangePassword,
      });

      const logs = await dispatchAccountCreatedNotifications({
        toEmail: user.email,
        toPhone: user.phone,
        fullName: user.fullName,
        username: user.username,
        tempPassword,
        roleName: role.name,
        otpEnabled,
        loginUrl,
        isManual: passwordMode === "manual",
      });
      await addNotificationLogs(logs);

      const emailLog = logs.find((l) => l.channel === "email");
      const smsLog = logs.find((l) => l.channel === "sms");
      const emailDelivered = emailLog?.status === "sent";
      const smsDelivered = smsLog?.status === "sent";

      const message = emailDelivered
        ? `User @${user.username} created! Username, password, and login link emailed to ${user.email}${smsDelivered ? ` & SMS sent to ${user.phone}` : ""}.`
        : emailLog?.status === "failed"
        ? `User @${user.username} created, but email sending failed (${emailLog.error || "SMTP error"}). Copy the username, password, and login link below.`
        : `User @${user.username} created (SMTP_PASS / SMS gateway not configured for live send). Copy the username, password, and login link below.`;

      await recordAudit(req, {
        eventType: "USER_CREATE",
        action: `Created user @${user.username} (${role.name}, mode: ${passwordMode}); email: ${emailLog?.status || "unknown"}`,
        target: { resourceType: "user", resourceId: user.id, label: `${user.fullName} <${user.email}>` },
        result: "success",
        severity: emailDelivered ? "info" : "warning",
        reason: emailLog?.error,
        relatedObjects: { roleId: role.id, otpEnabled, emailStatus: emailLog?.status, smsStatus: smsLog?.status },
      });

      res.status(201).json({
        user: sanitizeUser(user, role),
        notifications: logs,
        smtpConfigured: isSmtpConfigured(),
        emailDelivered,
        emailStatus: emailLog?.status || "logged_preview",
        emailError: emailLog?.error,
        smsDelivered,
        smsStatus: smsLog?.status || "logged_preview",
        loginUrl,
        tempPasswordFallback: !emailDelivered || passwordMode === "manual" ? tempPassword : tempPassword,
        message,
      });
    } catch (err) {
      console.error("Create user error:", err);
      res.status(500).json({ error: "Failed to create user." });
    }
  });

  app.put("/api/admin/users/:id", requireAuth, requirePermission("users_roles", "edit"), async (req: AuthedRequest, res) => {
    try {
      const id = String(req.params.id);
      const existing = await getUserById(id);
      if (!existing) {
        res.status(404).json({ error: "User not found." });
        return;
      }

      let phone = existing.phone;
      if (req.body?.phone !== undefined) {
        const normalized = normalizeEthiopianPhone(String(req.body.phone));
        if (!normalized) {
          res.status(400).json({ error: "Invalid Ethiopian phone number." });
          return;
        }
        phone = normalized;
      }

      const roleId = req.body?.roleId ? String(req.body.roleId) : existing.roleId;
      const role = await getRoleById(roleId);
      if (!role) {
        res.status(400).json({ error: "Role not found." });
        return;
      }

      const updated = await updateUser(id, {
        fullName: req.body?.fullName !== undefined ? String(req.body.fullName) : existing.fullName,
        email: req.body?.email !== undefined ? String(req.body.email) : existing.email,
        phone,
        roleId,
        otpEnabled: req.body?.otpEnabled !== undefined ? Boolean(req.body.otpEnabled) : existing.otpEnabled,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.isActive,
      });

      await recordAudit(req, {
        eventType: "USER_UPDATE",
        action: `Updated user account @${updated!.username} (Role: ${role.name}, OTP: ${updated!.otpEnabled ? "ON" : "OFF"})`,
        target: { resourceType: "user", resourceId: id, label: `${updated!.fullName} (@${updated!.username})` },
        result: "success",
      });

      res.json({ user: sanitizeUser(updated!, role), message: `User ${updated!.username} updated.` });
    } catch (err) {
      console.error("Update user error:", err);
      res.status(500).json({ error: "Failed to update user." });
    }
  });

  app.patch("/api/admin/users/:id/toggle-otp", requireAuth, requirePermission("users_roles", "edit"), async (req: AuthedRequest, res) => {
    try {
      const id = String(req.params.id);
      const existing = await getUserById(id);
      if (!existing) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      const nextVal = req.body?.otpEnabled !== undefined ? Boolean(req.body.otpEnabled) : !existing.otpEnabled;
      const updated = await updateUser(id, { otpEnabled: nextVal });
      const role = await getRoleById(updated!.roleId);

      await recordAudit(req, {
        eventType: "USER_OTP_TOGGLE",
        action: `${nextVal ? "Enabled" : "Disabled"} OTP requirement for @${updated!.username}`,
        target: { resourceType: "user", resourceId: id, label: updated!.username },
        result: "success",
      });

      res.json({
        user: sanitizeUser(updated!, role),
        message: `OTP ${nextVal ? "enabled" : "disabled"} for ${updated!.username}.`,
      });
    } catch (err) {
      console.error("Toggle OTP error:", err);
      res.status(500).json({ error: "Failed to toggle OTP." });
    }
  });

  app.post("/api/admin/users/:id/reset-password", requireAuth, requirePermission("users_roles", "edit"), async (req: AuthedRequest, res) => {
    try {
      const id = String(req.params.id);
      const user = await getUserById(id);
      if (!user) {
        res.status(404).json({ error: "User not found." });
        return;
      }

      const resetMode = req.body?.resetMode === "manual" ? "manual" : "auto";
      const manualPassword = String(req.body?.manualPassword || "");
      const sendNotifications = req.body?.sendNotifications !== false;
      const mustChangePassword =
        req.body?.mustChangePassword !== undefined ? Boolean(req.body.mustChangePassword) : true;

      if (resetMode === "manual") {
        const pwCheck = validateStrongPassword(manualPassword);
        if (!pwCheck.valid) {
          res.status(400).json({
            error:
              "Manual password must be 8+ characters and include uppercase, lowercase, number, and special character.",
          });
          return;
        }
      }

      const tempPassword = resetMode === "manual" ? manualPassword : generateMixedTempPassword(7);
      const loginUrl = getPortalLoginUrl(req);
      const updated = await updateUser(id, {
        passwordHash: hashPassword(tempPassword),
        mustChangePassword,
      });

      let logs: Awaited<ReturnType<typeof dispatchPasswordResetNotifications>> = [];
      if (sendNotifications) {
        logs = await dispatchPasswordResetNotifications({
          toEmail: user.email,
          toPhone: user.phone,
          fullName: user.fullName,
          username: user.username,
          tempPassword,
          loginUrl,
          isManual: resetMode === "manual",
        });
        await addNotificationLogs(logs);
      }

      const emailLog = logs.find((l) => l.channel === "email");
      const smsLog = logs.find((l) => l.channel === "sms");
      const emailDelivered = emailLog?.status === "sent";
      const smsDelivered = smsLog?.status === "sent";

      const message = !sendNotifications
        ? `Password manually reset for @${user.username}. Share the credentials and login link below.`
        : emailDelivered
        ? `${resetMode === "manual" ? "Manual password assigned" : "7-character temporary password generated"} and emailed with login link to ${user.email}${smsDelivered ? ` & SMS sent to ${user.phone}` : ""}.`
        : emailLog?.status === "failed"
        ? `Password reset for @${user.username}, but email failed (${emailLog.error || "SMTP error"}). Copy the credentials and login link below.`
        : `Password reset for @${user.username}. Copy the username, password, and login link below to share with the user.`;

      await recordAudit(req, {
        eventType: "PASSWORD_RESET",
        action: `Admin ${resetMode} password reset for @${user.username} (email: ${sendNotifications ? emailLog?.status || "unknown" : "skipped"})`,
        target: { resourceType: "user", resourceId: id, label: `${user.username} <${user.email}>` },
        result: "success",
        severity: !sendNotifications || emailDelivered ? "info" : "warning",
        reason: emailLog?.error,
        relatedObjects: { resetMode, mustChangePassword, emailStatus: emailLog?.status, smsStatus: smsLog?.status },
      });

      const role = await getRoleById(user.roleId);
      res.json({
        user: sanitizeUser(updated!, role),
        notifications: logs,
        smtpConfigured: isSmtpConfigured(),
        emailDelivered,
        emailStatus: emailLog?.status || "logged_preview",
        emailError: emailLog?.error,
        smsDelivered,
        smsStatus: smsLog?.status || "logged_preview",
        loginUrl,
        resetMode,
        tempPasswordFallback: tempPassword,
        message,
      });
    } catch (err) {
      console.error("Admin reset password error:", err);
      res.status(500).json({ error: "Failed to reset user password." });
    }
  });

  app.delete("/api/admin/users/:id", requireAuth, requirePermission("users_roles", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    if (req.auth!.user.id === id) {
      res.status(400).json({ error: "You cannot delete your own active account." });
      return;
    }
    const existing = await getUserById(id);
    const deleted = await deleteUser(id);
    if (!deleted) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "USER_DELETE",
      action: `Soft-deleted user @${existing?.username || id}`,
      target: { resourceType: "user", resourceId: id, label: existing?.email || id },
      result: "success",
    });
    res.json({ success: true, message: "User moved to archive (soft-deleted)." });
  });

  app.get("/api/admin/audit-logs", requireAuth, requirePermission("users_roles", "view"), async (_req, res) => {
    const logs = await listAuditLogs();
    res.json({
      logs,
      smtpConfigured: isSmtpConfigured(),
      smtpDiagnostics: getSmtpDiagnostics(),
    });
  });

  app.get("/api/admin/notifications", requireAuth, requirePermission("users_roles", "view"), async (_req, res) => {
    const logs = await listNotificationLogs();
    res.json({ logs, smtpConfigured: isSmtpConfigured(), smtpDiagnostics: getSmtpDiagnostics() });
  });

  app.post("/api/admin/test-email", requireAuth, requirePermission("theme", "edit"), async (req: AuthedRequest, res) => {
    const recipient = String(req.body?.toEmail || req.auth!.user.email || "").trim();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      res.status(400).json({ error: "Valid recipient email address required." });
      return;
    }
    const dispatch = await sendTestEmail(recipient);
    await addNotificationLogs([dispatch]);

    await recordAudit(req, {
      eventType: "SMTP_TEST",
      action: `Tested live SMTP delivery to ${recipient} (${dispatch.status})`,
      target: { resourceType: "smtp_gateway", label: recipient },
      result: dispatch.status === "sent" ? "success" : "failed",
      severity: dispatch.status === "sent" ? "info" : "warning",
      reason: dispatch.error,
    });

    if (dispatch.status !== "sent") {
      res.status(400).json({
        error: dispatch.error || "SMTP not configured or failed.",
        dispatch,
        diagnostics: getSmtpDiagnostics(),
      });
      return;
    }

    res.json({
      ok: true,
      dispatch,
      diagnostics: getSmtpDiagnostics(),
      message: `Live test email successfully delivered to ${recipient}!`,
    });
  });

  // --- Hero Section Slides ---

  app.post("/api/admin/hero-slides", requireAuth, requirePermission("hero_section", "create"), async (req: AuthedRequest, res) => {
    const items = await getHeroSlides();
    const imageUrl = String(req.body?.imageUrl || "/assets/image/hero_slide1.jpg").trim();
    if (!isSafeUrl(imageUrl)) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    const maxId = items.reduce((acc, s) => Math.max(acc, Number(s.id) || 0), 0);
    const created: HeroSlideRecord = {
      id: maxId + 1,
      badge: String(req.body?.badge || "FEATURED").trim(),
      title: String(req.body?.title || "").trim(),
      subtitle: String(req.body?.subtitle || "").trim(),
      actionText: String(req.body?.actionText || "Discover Services").trim(),
      secondaryActionText: String(req.body?.secondaryActionText || "Contact Us").trim(),
      actionRoute: String(req.body?.actionRoute || "service-web").trim(),
      imageUrl,
      sortOrder: Number(req.body?.sortOrder ?? items.length + 1),
      deletedAt: null,
    };
    if (!created.title) {
      res.status(400).json({ error: "Slide headline title is required." });
      return;
    }
    await saveHeroSlides([...items, created]);
    await recordAudit(req, {
      eventType: "HERO_CREATE",
      action: `Created hero slide "${created.title}"`,
      target: { resourceType: "hero_section", resourceId: String(created.id), label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Hero slide added." });
  });

  app.put("/api/admin/hero-slides/:id", requireAuth, requirePermission("hero_section", "edit"), async (req: AuthedRequest, res) => {
    const idNum = Number(req.params.id);
    const items = await getHeroSlides();
    if (req.body?.imageUrl && !isSafeUrl(String(req.body.imageUrl))) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    let updatedItem: HeroSlideRecord | null = null;
    const next = items.map((item) => {
      if (Number(item.id) !== idNum || item.deletedAt) return item;
      updatedItem = {
        ...item,
        badge: req.body?.badge !== undefined ? String(req.body.badge) : item.badge,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        subtitle: req.body?.subtitle !== undefined ? String(req.body.subtitle) : item.subtitle,
        actionText: req.body?.actionText !== undefined ? String(req.body.actionText) : item.actionText,
        secondaryActionText:
          req.body?.secondaryActionText !== undefined ? String(req.body.secondaryActionText) : item.secondaryActionText,
        actionRoute: req.body?.actionRoute !== undefined ? String(req.body.actionRoute) : item.actionRoute,
        imageUrl: req.body?.imageUrl !== undefined ? String(req.body.imageUrl) : item.imageUrl,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : item.sortOrder,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Hero slide not found." });
      return;
    }
    await saveHeroSlides(next);
    await recordAudit(req, {
      eventType: "HERO_UPDATE",
      action: `Updated hero slide "${(updatedItem as HeroSlideRecord).title}"`,
      target: { resourceType: "hero_section", resourceId: String(idNum), label: (updatedItem as HeroSlideRecord).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Hero slide updated." });
  });

  app.delete("/api/admin/hero-slides/:id", requireAuth, requirePermission("hero_section", "delete"), async (req: AuthedRequest, res) => {
    const idNum = Number(req.params.id);
    const items = await getHeroSlides();
    const deletedAt = new Date().toISOString();
    let deletedLabel = String(idNum);
    let found = false;
    const next = items.map((i) => {
      if (Number(i.id) === idNum && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Hero slide not found." });
      return;
    }
    await saveHeroSlides(next);
    await recordAudit(req, {
      eventType: "HERO_DELETE",
      action: `Soft-deleted hero slide "${deletedLabel}"`,
      target: { resourceType: "hero_section", resourceId: String(idNum), label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Hero slide soft-deleted." });
  });

  // --- Core Services ---

  app.post("/api/admin/core-services", requireAuth, requirePermission("core_services", "create"), async (req: AuthedRequest, res) => {
    const items = await getCoreServices();
    const imageUrl = String(req.body?.imageUrl || "/assets/image/services_web.jpg").trim();
    if (!isSafeUrl(imageUrl)) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    const created: CoreServiceCard = {
      id: `cs_${crypto.randomUUID().slice(0, 8)}`,
      badge: String(req.body?.badge || "SERVICE").trim(),
      title: String(req.body?.title || "").trim(),
      description: String(req.body?.description || "").trim(),
      imageUrl,
      route: String(req.body?.route || "service-web").trim(),
      orderServiceId: String(req.body?.orderServiceId || "web-dev").trim(),
      orderServiceTitle: String(req.body?.orderServiceTitle || req.body?.title || "Service").trim(),
      sortOrder: Number(req.body?.sortOrder ?? items.length + 1),
      deletedAt: null,
    };
    if (!created.title) {
      res.status(400).json({ error: "Title is required." });
      return;
    }
    await saveCoreServices([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Created core service card "${created.title}"`,
      target: { resourceType: "core_services", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Core service added." });
  });

  app.put("/api/admin/core-services/:id", requireAuth, requirePermission("core_services", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getCoreServices();
    if (req.body?.imageUrl && !isSafeUrl(String(req.body.imageUrl))) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    let updatedItem: CoreServiceCard | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        badge: req.body?.badge !== undefined ? String(req.body.badge) : item.badge,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        description: req.body?.description !== undefined ? String(req.body.description) : item.description,
        imageUrl: req.body?.imageUrl !== undefined ? String(req.body.imageUrl) : item.imageUrl,
        route: req.body?.route !== undefined ? String(req.body.route) : item.route,
        orderServiceId: req.body?.orderServiceId !== undefined ? String(req.body.orderServiceId) : item.orderServiceId,
        orderServiceTitle: req.body?.orderServiceTitle !== undefined ? String(req.body.orderServiceTitle) : item.orderServiceTitle,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : item.sortOrder,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Core service not found." });
      return;
    }
    await saveCoreServices(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated core service card "${(updatedItem as CoreServiceCard).title}"`,
      target: { resourceType: "core_services", resourceId: id, label: (updatedItem as CoreServiceCard).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Core service updated." });
  });

  app.delete("/api/admin/core-services/:id", requireAuth, requirePermission("core_services", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getCoreServices();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Core service not found." });
      return;
    }
    await saveCoreServices(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted core service card "${deletedLabel}"`,
      target: { resourceType: "core_services", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Core service soft-deleted." });
  });

  // --- Technology Partners ---

  app.post("/api/admin/partners", requireAuth, requirePermission("partners", "create"), async (req: AuthedRequest, res) => {
    const items = await getPartners();
    const name = String(req.body?.name || "").trim();
    const slug = String(req.body?.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).trim();
    if (!name) {
      res.status(400).json({ error: "Partner name is required." });
      return;
    }
    const created: PartnerRecord = {
      id: `p_${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      website: req.body?.website ? String(req.body.website).trim() : undefined,
      deletedAt: null,
    };
    await savePartners([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Added technology partner "${created.name}"`,
      target: { resourceType: "partners", resourceId: created.id, label: created.name },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Technology partner added." });
  });

  app.put("/api/admin/partners/:id", requireAuth, requirePermission("partners", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getPartners();
    let updatedItem: PartnerRecord | null = null;
    const next = items.map((item) => {
      if ((item.id !== id && item.slug !== id) || item.deletedAt) return item;
      updatedItem = {
        ...item,
        name: req.body?.name !== undefined ? String(req.body.name) : item.name,
        slug: req.body?.slug !== undefined ? String(req.body.slug) : item.slug,
        website: req.body?.website !== undefined ? String(req.body.website) : item.website,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Partner not found." });
      return;
    }
    await savePartners(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated technology partner "${(updatedItem as PartnerRecord).name}"`,
      target: { resourceType: "partners", resourceId: id, label: (updatedItem as PartnerRecord).name },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Technology partner updated." });
  });

  app.delete("/api/admin/partners/:id", requireAuth, requirePermission("partners", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getPartners();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if ((i.id === id || i.slug === id) && !i.deletedAt) {
        found = true;
        deletedLabel = i.name;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Partner not found." });
      return;
    }
    await savePartners(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted technology partner "${deletedLabel}"`,
      target: { resourceType: "partners", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Partner soft-deleted." });
  });

  // --- Meet Our Management ---

  app.post("/api/admin/management", requireAuth, requirePermission("management", "create"), async (req: AuthedRequest, res) => {
    const items = await getManagement();
    const imageUrl = String(req.body?.imageUrl || "/assets/image/sosina.png").trim();
    if (!isSafeUrl(imageUrl)) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    const created: ManagementMember = {
      id: `mgr_${crypto.randomUUID().slice(0, 8)}`,
      name: String(req.body?.name || "").trim(),
      role: String(req.body?.role || "").trim(),
      bio: String(req.body?.bio || "").trim(),
      imageUrl,
      sortOrder: Number(req.body?.sortOrder ?? items.length + 1),
      deletedAt: null,
    };
    if (!created.name || !created.role) {
      res.status(400).json({ error: "Name and role are required." });
      return;
    }
    await saveManagement([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Added management profile "${created.name}" (${created.role})`,
      target: { resourceType: "management", resourceId: created.id, label: created.name },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Management member added." });
  });

  app.put("/api/admin/management/:id", requireAuth, requirePermission("management", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getManagement();
    if (req.body?.imageUrl && !isSafeUrl(String(req.body.imageUrl))) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    let updatedItem: ManagementMember | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        name: req.body?.name !== undefined ? String(req.body.name) : item.name,
        role: req.body?.role !== undefined ? String(req.body.role) : item.role,
        bio: req.body?.bio !== undefined ? String(req.body.bio) : item.bio,
        imageUrl: req.body?.imageUrl !== undefined ? String(req.body.imageUrl) : item.imageUrl,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : item.sortOrder,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Management member not found." });
      return;
    }
    await saveManagement(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated management profile "${(updatedItem as ManagementMember).name}"`,
      target: { resourceType: "management", resourceId: id, label: (updatedItem as ManagementMember).name },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Management member updated." });
  });

  app.delete("/api/admin/management/:id", requireAuth, requirePermission("management", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getManagement();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.name;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Management member not found." });
      return;
    }
    await saveManagement(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted management profile "${deletedLabel}"`,
      target: { resourceType: "management", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Management member soft-deleted." });
  });

  // --- Why Choose En-Tech S.C ---

  app.post("/api/admin/why-choose", requireAuth, requirePermission("why_choose", "create"), async (req: AuthedRequest, res) => {
    const items = await getWhyChoose();
    const created: BenefitRecord = {
      id: `wc_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || "").trim(),
      description: String(req.body?.description || "").trim(),
      iconName: String(req.body?.iconName || "Lightbulb").trim(),
      sortOrder: Number(req.body?.sortOrder ?? items.length + 1),
      deletedAt: null,
    };
    if (!created.title) {
      res.status(400).json({ error: "Title is required." });
      return;
    }
    await saveWhyChoose([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Added Why Choose card "${created.title}"`,
      target: { resourceType: "why_choose", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Benefit card added." });
  });

  app.put("/api/admin/why-choose/:id", requireAuth, requirePermission("why_choose", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getWhyChoose();
    let updatedItem: BenefitRecord | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        description: req.body?.description !== undefined ? String(req.body.description) : item.description,
        iconName: req.body?.iconName !== undefined ? String(req.body.iconName) : item.iconName,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : item.sortOrder,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Benefit item not found." });
      return;
    }
    await saveWhyChoose(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated Why Choose card "${(updatedItem as BenefitRecord).title}"`,
      target: { resourceType: "why_choose", resourceId: id, label: (updatedItem as BenefitRecord).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Benefit card updated." });
  });

  app.delete("/api/admin/why-choose/:id", requireAuth, requirePermission("why_choose", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getWhyChoose();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Benefit item not found." });
      return;
    }
    await saveWhyChoose(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted Why Choose card "${deletedLabel}"`,
      target: { resourceType: "why_choose", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Benefit card soft-deleted." });
  });

  // --- Our Core Values ---

  app.post("/api/admin/core-values", requireAuth, requirePermission("core_values", "create"), async (req: AuthedRequest, res) => {
    const items = await getCoreValues();
    const created: CoreValueRecord = {
      id: `cv_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || "").trim(),
      amharicTitle: String(req.body?.amharicTitle || "").trim(),
      description: String(req.body?.description || "").trim(),
      iconName: String(req.body?.iconName || "Star").trim(),
      sortOrder: Number(req.body?.sortOrder ?? items.length + 1),
      deletedAt: null,
    };
    if (!created.title) {
      res.status(400).json({ error: "Title is required." });
      return;
    }
    await saveCoreValues([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Added core value "${created.title}"`,
      target: { resourceType: "core_values", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Core value added." });
  });

  app.put("/api/admin/core-values/:id", requireAuth, requirePermission("core_values", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getCoreValues();
    let updatedItem: CoreValueRecord | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        amharicTitle: req.body?.amharicTitle !== undefined ? String(req.body.amharicTitle) : item.amharicTitle,
        description: req.body?.description !== undefined ? String(req.body.description) : item.description,
        iconName: req.body?.iconName !== undefined ? String(req.body.iconName) : item.iconName,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : item.sortOrder,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Core value not found." });
      return;
    }
    await saveCoreValues(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated core value "${(updatedItem as CoreValueRecord).title}"`,
      target: { resourceType: "core_values", resourceId: id, label: (updatedItem as CoreValueRecord).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Core value updated." });
  });

  app.delete("/api/admin/core-values/:id", requireAuth, requirePermission("core_values", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getCoreValues();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Core value not found." });
      return;
    }
    await saveCoreValues(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted core value "${deletedLabel}"`,
      target: { resourceType: "core_values", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Core value soft-deleted." });
  });

  // --- Services & Detailed Services ---

  app.post("/api/admin/services", requireAuth, requirePermission("services", "create"), async (req: AuthedRequest, res) => {
    const items = await getServices();
    const created: ServiceCatalogItem = {
      id: `srv_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || "").trim(),
      shortDesc: String(req.body?.shortDesc || "").trim(),
      description: String(req.body?.description || "").trim(),
      category: (req.body?.category || "web-dev") as ServiceCatalogItem["category"],
      subCategory: req.body?.subCategory ? String(req.body.subCategory).trim() : undefined,
      features: Array.isArray(req.body?.features) ? req.body.features.map(String) : [],
      priceEst: String(req.body?.priceEst || "$1,000 - $5,000").trim(),
      deletedAt: null,
    };
    if (!created.title) {
      res.status(400).json({ error: "Service title is required." });
      return;
    }
    await saveServices([...items, created]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Added service package "${created.title}" (${created.category})`,
      target: { resourceType: "services", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Service package added." });
  });

  app.put("/api/admin/services/:id", requireAuth, requirePermission("services", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getServices();
    let updatedItem: ServiceCatalogItem | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        shortDesc: req.body?.shortDesc !== undefined ? String(req.body.shortDesc) : item.shortDesc,
        description: req.body?.description !== undefined ? String(req.body.description) : item.description,
        category: req.body?.category !== undefined ? req.body.category : item.category,
        subCategory: req.body?.subCategory !== undefined ? String(req.body.subCategory) : item.subCategory,
        features: Array.isArray(req.body?.features) ? req.body.features.map(String) : item.features,
        priceEst: req.body?.priceEst !== undefined ? String(req.body.priceEst) : item.priceEst,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Service item not found." });
      return;
    }
    await saveServices(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated service package "${(updatedItem as ServiceCatalogItem).title}"`,
      target: { resourceType: "services", resourceId: id, label: (updatedItem as ServiceCatalogItem).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Service package updated." });
  });

  app.delete("/api/admin/services/:id", requireAuth, requirePermission("services", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getServices();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Service item not found." });
      return;
    }
    await saveServices(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted service package "${deletedLabel}"`,
      target: { resourceType: "services", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Service package soft-deleted." });
  });

  app.put("/api/admin/service-details/:category", requireAuth, requirePermission("services", "edit"), async (req: AuthedRequest, res) => {
    const category = String(req.params.category);
    const map = await getDetailedServices();
    const existing = map[category];
    if (!existing) {
      res.status(404).json({ error: "Service category not found." });
      return;
    }
    if (req.body?.bannerImage && !isSafeUrl(String(req.body.bannerImage))) {
      res.status(400).json({ error: "Invalid banner image URL." });
      return;
    }
    const updated: DetailedServiceSection = {
      ...existing,
      title: req.body?.title !== undefined ? String(req.body.title) : existing.title,
      bannerImage: req.body?.bannerImage !== undefined ? String(req.body.bannerImage) : existing.bannerImage,
      introText: req.body?.introText !== undefined ? String(req.body.introText) : existing.introText,
      approachTitle: req.body?.approachTitle !== undefined ? String(req.body.approachTitle) : existing.approachTitle,
      approachSteps: Array.isArray(req.body?.approachSteps) ? req.body.approachSteps : existing.approachSteps,
      actionTitle: req.body?.actionTitle !== undefined ? String(req.body.actionTitle) : existing.actionTitle,
      actionBlocks: Array.isArray(req.body?.actionBlocks) ? req.body.actionBlocks : existing.actionBlocks,
      deliveredProjects: Array.isArray(req.body?.deliveredProjects) ? req.body.deliveredProjects : existing.deliveredProjects,
    };
    map[category] = updated;
    await saveDetailedServices(map);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated service page details for "${updated.title}"`,
      target: { resourceType: "services", resourceId: category, label: updated.title },
      result: "success",
    });
    res.json({ item: updated, message: "Dedicated service page details updated." });
  });

  // --- Successfully Delivered Projects ---

  app.post("/api/admin/projects", requireAuth, requirePermission("projects", "create"), async (req: AuthedRequest, res) => {
    const items = (await getDeliveredProjects()) || [];
    const projectTitle = String(req.body?.projectTitle || "").trim();
    const companyName = String(req.body?.companyName || "").trim();
    const category = String(req.body?.category || "").trim();
    const subCategory = String(req.body?.subCategory || "").trim();
    const deployLink = String(req.body?.deployLink || "").trim();
    const companyLogo = String(req.body?.companyLogo || "/assets/image/logo_light.png").trim();
    const imageUrl = String(req.body?.imageUrl || "/assets/image/web_project1.jpg").trim();
    const deliveryDate = String(req.body?.deliveryDate || new Date().toISOString().slice(0, 10)).trim();
    const description = String(req.body?.description || "").trim();
    const clientSector = String(req.body?.clientSector || "").trim();
    const technologies = Array.isArray(req.body?.technologies)
      ? req.body.technologies.map((t: unknown) => String(t).trim()).filter(Boolean)
      : String(req.body?.technologies || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const theme = await getTheme();
    const allowedCategories =
      Array.isArray(theme.projectCategories) && theme.projectCategories.length > 0
        ? theme.projectCategories
        : [...PROJECT_CATEGORIES];

    if (!projectTitle || !companyName || !category) {
      res.status(400).json({ error: "Project title, company name, and category are required." });
      return;
    }
    if (!allowedCategories.some((c) => c.toLowerCase() === category.toLowerCase())) {
      res.status(400).json({ error: "Invalid project category selected." });
      return;
    }
    if (category === "Graphics Design" && !subCategory) {
      res.status(400).json({ error: "Please select or enter a Graphics Design sub-category." });
      return;
    }
    if (!isSafeUrl(companyLogo) || !isSafeUrl(imageUrl)) {
      res.status(400).json({ error: "Invalid image or logo URL." });
      return;
    }
    if (!isStrictHttpUrl(deployLink)) {
      res.status(400).json({ error: "Deployed project link must start with https:// or http://." });
      return;
    }

    const created: DeliveredProjectRecord = {
      id: `proj_${crypto.randomUUID().slice(0, 8)}`,
      projectTitle,
      companyName,
      companyLogo,
      imageUrl,
      category,
      subCategory: category === "Graphics Design" ? subCategory : "",
      deployLink,
      deliveryDate,
      description,
      clientSector,
      technologies,
      featured: Boolean(req.body?.featured),
      sortOrder: Number(req.body?.sortOrder) || items.length + 1,
      createdAt: new Date().toISOString(),
      deletedAt: null,
    };

    await saveDeliveredProjects([created, ...items]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Posted delivered project "${created.projectTitle}" for ${created.companyName} (${created.category}${created.subCategory ? ` / ${created.subCategory}` : ""})`,
      target: { resourceType: "projects", resourceId: created.id, label: created.projectTitle },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Delivered project posted successfully." });
  });

  app.put("/api/admin/projects/:id", requireAuth, requirePermission("projects", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = (await getDeliveredProjects()) || [];

    if (req.body?.category !== undefined) {
      const cat = String(req.body.category).trim();
      const theme = await getTheme();
      const allowedCategories =
        Array.isArray(theme.projectCategories) && theme.projectCategories.length > 0
          ? theme.projectCategories
          : [...PROJECT_CATEGORIES];
      if (!allowedCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
        res.status(400).json({ error: "Invalid project category selected." });
        return;
      }
    }
    if (req.body?.companyLogo !== undefined && !isSafeUrl(String(req.body.companyLogo))) {
      res.status(400).json({ error: "Invalid company logo URL." });
      return;
    }
    if (req.body?.imageUrl !== undefined && !isSafeUrl(String(req.body.imageUrl))) {
      res.status(400).json({ error: "Invalid project image URL." });
      return;
    }
    if (req.body?.deployLink !== undefined && !isStrictHttpUrl(String(req.body.deployLink))) {
      res.status(400).json({ error: "Deployed project link must start with https:// or http://." });
      return;
    }

    let updatedItem: DeliveredProjectRecord | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      const nextCategory = req.body?.category !== undefined ? String(req.body.category).trim() : item.category;
      const nextSub =
        nextCategory === "Graphics Design"
          ? req.body?.subCategory !== undefined
            ? String(req.body.subCategory).trim()
            : item.subCategory || ""
          : "";
      const nextTech =
        req.body?.technologies !== undefined
          ? Array.isArray(req.body.technologies)
            ? req.body.technologies.map((t: unknown) => String(t).trim()).filter(Boolean)
            : String(req.body.technologies)
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
          : item.technologies;

      updatedItem = {
        ...item,
        projectTitle: req.body?.projectTitle !== undefined ? String(req.body.projectTitle).trim() : item.projectTitle,
        companyName: req.body?.companyName !== undefined ? String(req.body.companyName).trim() : item.companyName,
        companyLogo: req.body?.companyLogo !== undefined ? String(req.body.companyLogo).trim() : item.companyLogo,
        imageUrl: req.body?.imageUrl !== undefined ? String(req.body.imageUrl).trim() : item.imageUrl,
        category: nextCategory,
        subCategory: nextSub,
        deployLink: req.body?.deployLink !== undefined ? String(req.body.deployLink).trim() : item.deployLink,
        deliveryDate: req.body?.deliveryDate !== undefined ? String(req.body.deliveryDate).trim() : item.deliveryDate,
        description: req.body?.description !== undefined ? String(req.body.description).trim() : item.description,
        clientSector: req.body?.clientSector !== undefined ? String(req.body.clientSector).trim() : item.clientSector,
        technologies: nextTech,
        featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : item.featured,
        sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) || item.sortOrder : item.sortOrder,
      };
      return updatedItem;
    });

    if (!updatedItem) {
      res.status(404).json({ error: "Delivered project not found." });
      return;
    }

    const savedProject = updatedItem as DeliveredProjectRecord;
    await saveDeliveredProjects(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated delivered project "${savedProject.projectTitle}" (${savedProject.companyName})`,
      target: { resourceType: "projects", resourceId: id, label: savedProject.projectTitle },
      result: "success",
    });
    res.json({ item: savedProject, message: "Delivered project updated successfully." });
  });

  app.delete("/api/admin/projects/:id", requireAuth, requirePermission("projects", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = (await getDeliveredProjects()) || [];
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((item) => {
      if (item.id === id && !item.deletedAt) {
        found = true;
        deletedLabel = `${item.projectTitle} (${item.companyName})`;
        return { ...item, deletedAt };
      }
      return item;
    });
    if (!found) {
      res.status(404).json({ error: "Delivered project not found." });
      return;
    }
    await saveDeliveredProjects(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted delivered project "${deletedLabel}"`,
      target: { resourceType: "projects", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Delivered project soft-deleted." });
  });

  // --- Vacancy ---

  app.post("/api/admin/vacancies", requireAuth, requirePermission("vacancy", "create"), async (req: AuthedRequest, res) => {
    const items = await getVacancies();
    const startDate = String(req.body?.startDate || "").trim();
    const endDate = String(req.body?.endDate || "").trim();
    if (!String(req.body?.title || "").trim()) {
      res.status(400).json({ error: "Vacancy title is required." });
      return;
    }
    if (!startDate || !endDate) {
      res.status(400).json({ error: "Both Start Date and End Date are required." });
      return;
    }
    const applyIn = req.body?.applyIn === "In Person" ? "In Person" : "Online";
    const applyInstructions = String(req.body?.applyInstructions || "").trim();
    const created: VacancyRecord = {
      id: `vac_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || "").trim(),
      vacancyNumber: String(req.body?.vacancyNumber || `EN-TE/EXT/${Date.now().toString().slice(-4)}/2026`).trim(),
      postedDate: new Date().toISOString(),
      vacancyType: req.body?.vacancyType === "past" ? "past" : "new",
      status: String(req.body?.status || "Open").trim(),
      education: String(req.body?.education || "").trim(),
      experience: String(req.body?.experience || "Work experience as specified.").trim(),
      placeOfWork: String(req.body?.placeOfWork || "Head Office, Addis Ababa").trim(),
      salary: String(req.body?.salary || "As Per The Company's Salary Scale & Attractive").trim(),
      positions: String(req.body?.positions || "1 position").trim(),
      appliedDate: String(req.body?.appliedDate || new Date().toDateString()).trim(),
      applicationId: String(req.body?.applicationId || `APP_${Date.now()}`).trim(),
      startDate,
      endDate,
      rolesAndResp: String(req.body?.rolesAndResp || "").trim(),
      jobPurpose: String(req.body?.jobPurpose || req.body?.rolesAndResp || "").trim(),
      applyIn,
      applyInstructions,
      deletedAt: null,
    };
    await saveVacancies([created, ...items]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Published vacancy "${created.title}" (${created.vacancyNumber}, Apply In: ${created.applyIn})`,
      target: { resourceType: "vacancy", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "Vacancy published successfully." });
  });

  app.put("/api/admin/vacancies/:id", requireAuth, requirePermission("vacancy", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getVacancies();
    let updatedItem: VacancyRecord | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        vacancyNumber: req.body?.vacancyNumber !== undefined ? String(req.body.vacancyNumber) : item.vacancyNumber,
        vacancyType: req.body?.vacancyType !== undefined ? (req.body.vacancyType === "past" ? "past" : "new") : item.vacancyType,
        status: req.body?.status !== undefined ? String(req.body.status) : item.status,
        education: req.body?.education !== undefined ? String(req.body.education) : item.education,
        experience: req.body?.experience !== undefined ? String(req.body.experience) : item.experience,
        placeOfWork: req.body?.placeOfWork !== undefined ? String(req.body.placeOfWork) : item.placeOfWork,
        salary: req.body?.salary !== undefined ? String(req.body.salary) : item.salary,
        positions: req.body?.positions !== undefined ? String(req.body.positions) : item.positions,
        startDate: req.body?.startDate !== undefined ? String(req.body.startDate) : item.startDate,
        endDate: req.body?.endDate !== undefined ? String(req.body.endDate) : item.endDate,
        rolesAndResp: req.body?.rolesAndResp !== undefined ? String(req.body.rolesAndResp) : item.rolesAndResp,
        jobPurpose: req.body?.jobPurpose !== undefined ? String(req.body.jobPurpose) : item.jobPurpose,
        applyIn:
          req.body?.applyIn !== undefined
            ? req.body.applyIn === "In Person"
              ? "In Person"
              : "Online"
            : item.applyIn || "Online",
        applyInstructions:
          req.body?.applyInstructions !== undefined ? String(req.body.applyInstructions).trim() : item.applyInstructions,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "Vacancy not found." });
      return;
    }
    await saveVacancies(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated vacancy "${(updatedItem as VacancyRecord).title}"`,
      target: { resourceType: "vacancy", resourceId: id, label: (updatedItem as VacancyRecord).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "Vacancy updated." });
  });

  app.delete("/api/admin/vacancies/:id", requireAuth, requirePermission("vacancy", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getVacancies();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "Vacancy not found." });
      return;
    }
    await saveVacancies(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted vacancy "${deletedLabel}"`,
      target: { resourceType: "vacancy", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "Vacancy soft-deleted." });
  });

  app.get("/api/admin/vacancy-applications", requireAuth, requirePermission("vacancy", "view"), async (_req, res) => {
    const applications = await listVacancyApplications();
    res.json({ applications });
  });

  app.patch("/api/admin/vacancy-applications/:id", requireAuth, requirePermission("vacancy", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const status = String(req.body?.status || "");
    if (!["pending", "shortlisted", "interview", "rejected"].includes(status)) {
      res.status(400).json({ error: "Invalid application status." });
      return;
    }
    const ok = await updateVacancyApplicationStatus(id, status as "pending" | "shortlisted" | "interview" | "rejected");
    if (!ok) {
      res.status(404).json({ error: "Application not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "VACANCY_APP_STATUS",
      action: `Updated vacancy application ${id} status to "${status}"`,
      target: { resourceType: "vacancy_applications", resourceId: id, label: status },
      result: "success",
    });
    res.json({ success: true, message: "Applicant status updated." });
  });

  app.delete("/api/admin/vacancy-applications/:id", requireAuth, requirePermission("vacancy", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const ok = await deleteVacancyApplication(id);
    if (!ok) {
      res.status(404).json({ error: "Application not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "VACANCY_APP_DELETE",
      action: `Soft-deleted vacancy application ${id}`,
      target: { resourceType: "vacancy_applications", resourceId: id, label: id },
      result: "success",
    });
    res.json({ success: true, message: "Application moved to archive (soft-deleted)." });
  });

  app.get("/api/admin/cv/:id", requireAuth, requirePermission("vacancy", "view"), async (req: AuthedRequest, res) => {
    try {
      const id = String(req.params.id || "").trim();
      if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
        res.status(400).json({ error: "Invalid CV asset ID." });
        return;
      }
      const asset = await getMediaAssetById(id);
      if (!asset) {
        res.status(404).json({ error: "CV file not found." });
        return;
      }
      const safeName = asset.filename.replace(/[^a-zA-Z0-9._-]/g, "_") || "applicant_cv.pdf";
      const buf = Buffer.from(asset.dataBase64, "base64");
      res.setHeader("Content-Type", asset.mimeType);
      res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.send(buf);
    } catch (err) {
      console.error("CV download error:", err);
      res.status(500).json({ error: "Failed to download CV file." });
    }
  });

  // --- News Posts ---

  app.post("/api/admin/news", requireAuth, requirePermission("news", "create"), async (req: AuthedRequest, res) => {
    const items = await getNews();
    const imageUrl = String(req.body?.imageUrl || "/assets/image/web_banner.jpg").trim();
    if (!isSafeUrl(imageUrl)) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    const created: NewsPostRecord = {
      id: `news_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || "").trim(),
      category: String(req.body?.category || "Announcement").trim(),
      summary: String(req.body?.summary || "").trim(),
      content: String(req.body?.content || req.body?.summary || "").trim(),
      imageUrl,
      authorName: req.auth!.user.fullName,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : true,
      publishedAt: new Date().toISOString(),
      deletedAt: null,
    };
    if (!created.title || !created.summary) {
      res.status(400).json({ error: "News title and summary are required." });
      return;
    }
    await saveNews([created, ...items]);
    await recordAudit(req, {
      eventType: "CONTENT_CREATE",
      action: `Published news article "${created.title}" (${created.published ? "Published" : "Draft"})`,
      target: { resourceType: "news", resourceId: created.id, label: created.title },
      result: "success",
    });
    res.status(201).json({ item: created, message: "News article published." });
  });

  app.put("/api/admin/news/:id", requireAuth, requirePermission("news", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getNews();
    if (req.body?.imageUrl && !isSafeUrl(String(req.body.imageUrl))) {
      res.status(400).json({ error: "Invalid image URL." });
      return;
    }
    let updatedItem: NewsPostRecord | null = null;
    const next = items.map((item) => {
      if (item.id !== id || item.deletedAt) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? String(req.body.title) : item.title,
        category: req.body?.category !== undefined ? String(req.body.category) : item.category,
        summary: req.body?.summary !== undefined ? String(req.body.summary) : item.summary,
        content: req.body?.content !== undefined ? String(req.body.content) : item.content,
        imageUrl: req.body?.imageUrl !== undefined ? String(req.body.imageUrl) : item.imageUrl,
        published: req.body?.published !== undefined ? Boolean(req.body.published) : item.published,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      res.status(404).json({ error: "News post not found." });
      return;
    }
    await saveNews(next);
    await recordAudit(req, {
      eventType: "CONTENT_UPDATE",
      action: `Updated news article "${(updatedItem as NewsPostRecord).title}"`,
      target: { resourceType: "news", resourceId: id, label: (updatedItem as NewsPostRecord).title },
      result: "success",
    });
    res.json({ item: updatedItem, message: "News article updated." });
  });

  app.delete("/api/admin/news/:id", requireAuth, requirePermission("news", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const items = await getNews();
    const deletedAt = new Date().toISOString();
    let found = false;
    let deletedLabel = id;
    const next = items.map((i) => {
      if (i.id === id && !i.deletedAt) {
        found = true;
        deletedLabel = i.title;
        return { ...i, deletedAt };
      }
      return i;
    });
    if (!found) {
      res.status(404).json({ error: "News post not found." });
      return;
    }
    await saveNews(next);
    await recordAudit(req, {
      eventType: "CONTENT_DELETE",
      action: `Soft-deleted news article "${deletedLabel}"`,
      target: { resourceType: "news", resourceId: id, label: deletedLabel },
      result: "success",
    });
    res.json({ success: true, message: "News article soft-deleted." });
  });

  // --- Database Image Upload ---

  app.post("/api/admin/upload-image", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const role = req.auth!.role;
      const canUpload =
        role.slug === "super_admin" ||
        (["hero_section", "core_services", "management", "services", "projects", "news"] as PermissionModule[]).some(
          (m) => hasRolePermission(role, m, "create") || hasRolePermission(role, m, "edit")
        );
      if (!canUpload) {
        await recordAudit(req, {
          eventType: "PERMISSION_DENIED",
          action: "Attempted media upload without create/edit content permission",
          target: { resourceType: "media_upload", label: "Media Upload" },
          result: "failed",
          severity: "warning",
        });
        res.status(403).json({ error: "Permission denied: image upload requires content create/edit permission." });
        return;
      }

      const dataUrl = String(req.body?.dataUrl || "").trim();
      const rawFilename = String(req.body?.filename || "upload.png").trim().slice(0, 120);
      const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: "Invalid image format. Only PNG, JPG, WEBP, and GIF files are allowed." });
        return;
      }

      const declaredMime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
      const base64Body = match[2];
      const buffer = Buffer.from(base64Body, "base64");

      if (buffer.length < 12 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: "Image must be non-empty and under 5 MB." });
        return;
      }

      const isPng =
        buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isGif =
        buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
      const isWebp =
        buffer[0] === 0x52 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x46 &&
        buffer[8] === 0x57 &&
        buffer[9] === 0x45 &&
        buffer[10] === 0x42 &&
        buffer[11] === 0x50;

      const magicMatches =
        (declaredMime === "image/png" && isPng) ||
        (declaredMime === "image/jpeg" && isJpeg) ||
        (declaredMime === "image/gif" && isGif) ||
        (declaredMime === "image/webp" && isWebp);

      if (!magicMatches) {
        res.status(400).json({ error: "File contents do not match a valid PNG, JPEG, GIF, or WEBP image." });
        return;
      }

      const cleanFilename = rawFilename.replace(/[^a-zA-Z0-9._-]/g, "_") || "image.png";
      const asset = await saveMediaAsset({
        filename: cleanFilename,
        mimeType: declaredMime,
        dataBase64: base64Body,
        sizeBytes: buffer.length,
        uploadedBy: req.auth!.user.username,
      });

      await recordAudit(req, {
        eventType: "MEDIA_UPLOAD",
        action: `Uploaded image "${cleanFilename}" (${Math.round(buffer.length / 1024)} KB)`,
        target: { resourceType: "media", resourceId: asset.id, label: cleanFilename },
        result: "success",
      });

      res.status(201).json({
        id: asset.id,
        url: `/api/media/${asset.id}`,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        message: "Image uploaded and stored in database.",
      });
    } catch (err) {
      console.error("Image upload failed:", err);
      res.status(500).json({ error: "Failed to upload image." });
    }
  });

  // --- Theme & System Settings ---

  app.put("/api/admin/theme", requireAuth, requirePermission("theme", "edit"), async (req: AuthedRequest, res) => {
    const current = await getTheme();
    const pickHexOrEmpty = (val: unknown, fallback: string, allowEmpty = true): string => {
      if (val === undefined) return fallback;
      const s = String(val).trim();
      if (allowEmpty && s === "") return "";
      if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
      return fallback;
    };

    let nextCategories = current.projectCategories || [...PROJECT_CATEGORIES];
    if (Array.isArray(req.body?.projectCategories)) {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const raw of req.body.projectCategories) {
        const val = String(raw || "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          cleaned.push(val);
        }
      }
      if (cleaned.length > 0) {
        nextCategories = cleaned;
      }
    }

    const updated: ThemeSettingsRecord = {
      defaultMode:
        req.body?.defaultMode === "dark"
          ? "dark"
          : req.body?.defaultMode === "light"
          ? "light"
          : current.defaultMode,
      primaryColor: pickHexOrEmpty(req.body?.primaryColor, current.primaryColor, false),
      actionButtonColor: pickHexOrEmpty(req.body?.actionButtonColor, current.actionButtonColor, false),
      accentColor: pickHexOrEmpty(req.body?.accentColor, current.accentColor, false),
      sidebarBgColor: pickHexOrEmpty(req.body?.sidebarBgColor, current.sidebarBgColor, true),
      sidebarTextColor: pickHexOrEmpty(req.body?.sidebarTextColor, current.sidebarTextColor, true),
      pageTitleColor: pickHexOrEmpty(req.body?.pageTitleColor, current.pageTitleColor, true),
      cardBorderColor: pickHexOrEmpty(req.body?.cardBorderColor, current.cardBorderColor, true),
      darkBorderColor: pickHexOrEmpty(req.body?.darkBorderColor, current.darkBorderColor || "#FAEA07", false),
      cardDisplayMethod:
        req.body?.cardDisplayMethod === "2px"
          ? "2px"
          : req.body?.cardDisplayMethod === "1px"
          ? "1px"
          : current.cardDisplayMethod,
      cardBgColor: pickHexOrEmpty(req.body?.cardBgColor, current.cardBgColor, true),
      tableBorderColor: pickHexOrEmpty(req.body?.tableBorderColor, current.tableBorderColor, true),
      tableHeaderColor: pickHexOrEmpty(req.body?.tableHeaderColor, current.tableHeaderColor, true),
      workspaceBgColor: pickHexOrEmpty(req.body?.workspaceBgColor, current.workspaceBgColor, true),
      workspaceTextColor: pickHexOrEmpty(req.body?.workspaceTextColor, current.workspaceTextColor, true),
      companyName:
        req.body?.companyName !== undefined
          ? String(req.body.companyName).trim() || current.companyName
          : current.companyName,
      tagline:
        req.body?.tagline !== undefined
          ? String(req.body.tagline).trim() || current.tagline
          : current.tagline,
      supportEmail:
        req.body?.supportEmail !== undefined
          ? String(req.body.supportEmail).trim() || current.supportEmail
          : current.supportEmail,
      supportPhone:
        req.body?.supportPhone !== undefined
          ? String(req.body.supportPhone).trim() || current.supportPhone
          : current.supportPhone,
      headquarters:
        req.body?.headquarters !== undefined
          ? String(req.body.headquarters).trim() || current.headquarters
          : current.headquarters,
      enforceOtpPolicy:
        req.body?.enforceOtpPolicy !== undefined ? Boolean(req.body.enforceOtpPolicy) : current.enforceOtpPolicy,
      otpExpiryMinutes:
        req.body?.otpExpiryMinutes !== undefined
          ? Math.min(60, Math.max(2, Number(req.body.otpExpiryMinutes) || 10))
          : current.otpExpiryMinutes,
      projectCategories: nextCategories,
    };
    await saveTheme(updated);
    await recordAudit(req, {
      eventType: "CONFIG_UPDATE",
      action: `Updated system theme & portal settings (mode: ${updated.defaultMode}, darkBorder: ${updated.darkBorderColor}, categories: ${updated.projectCategories.length})`,
      target: { resourceType: "theme_settings", label: updated.companyName },
      result: "success",
    });
    res.json({ theme: updated, message: "Settings & theme saved to database." });
  });

  // --- Subscribers, Orders, Contacts ---

  app.get("/api/admin/subscribers", requireAuth, requirePermission("subscribers", "view"), async (_req, res) => {
    const subscribers = await listSubscribers();
    res.json({ subscribers });
  });

  app.delete("/api/admin/subscribers/:id", requireAuth, requirePermission("subscribers", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const ok = await deleteSubscriber(id);
    if (!ok) {
      res.status(404).json({ error: "Subscriber not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "SUBSCRIBER_DELETE",
      action: `Soft-deleted subscriber record (${id})`,
      target: { resourceType: "subscribers", resourceId: id, label: id },
      result: "success",
    });
    res.json({ success: true, message: "Subscriber soft-deleted." });
  });

  app.get("/api/admin/orders", requireAuth, requirePermission("orders", "view"), async (_req, res) => {
    const [orders, contacts] = await Promise.all([listOrders(), listContactMessages()]);
    res.json({ orders, contacts });
  });

  app.patch("/api/admin/orders/:id", requireAuth, requirePermission("orders", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const status = req.body?.status;
    if (!["pending", "in_progress", "completed"].includes(status)) {
      res.status(400).json({ error: "Invalid status." });
      return;
    }
    const ok = await updateOrderStatus(id, status);
    if (!ok) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "ORDER_STATUS",
      action: `Changed service order ${id} status to "${status}"`,
      target: { resourceType: "orders", resourceId: id, label: status },
      result: "success",
    });
    res.json({ success: true, message: "Order status updated." });
  });

  app.delete("/api/admin/orders/:id", requireAuth, requirePermission("orders", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const ok = await deleteOrder(id);
    if (!ok) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "ORDER_DELETE",
      action: `Soft-deleted service order ${id}`,
      target: { resourceType: "orders", resourceId: id, label: id },
      result: "success",
    });
    res.json({ success: true, message: "Order soft-deleted." });
  });

  app.patch("/api/admin/contacts/:id", requireAuth, requirePermission("orders", "edit"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const status = req.body?.status;
    if (!["new", "reviewed", "resolved"].includes(status)) {
      res.status(400).json({ error: "Invalid status." });
      return;
    }
    const ok = await updateContactStatus(id, status);
    if (!ok) {
      res.status(404).json({ error: "Contact message not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "CONTACT_STATUS",
      action: `Changed contact inquiry ${id} status to "${status}"`,
      target: { resourceType: "contacts", resourceId: id, label: status },
      result: "success",
    });
    res.json({ success: true, message: "Contact status updated." });
  });

  app.delete("/api/admin/contacts/:id", requireAuth, requirePermission("orders", "delete"), async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const ok = await deleteContactMessage(id);
    if (!ok) {
      res.status(404).json({ error: "Contact message not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "CONTACT_DELETE",
      action: `Soft-deleted contact inquiry ${id}`,
      target: { resourceType: "contacts", resourceId: id, label: id },
      result: "success",
    });
    res.json({ success: true, message: "Contact message soft-deleted." });
  });

  // --- Soft-Deleted Archive, Restore & Record-Only Permanent Delete ---

  const ENTITY_MODULE_MAP: Record<string, PermissionModule> = {
    hero_section: "hero_section",
    core_services: "core_services",
    partners: "partners",
    management: "management",
    why_choose: "why_choose",
    core_values: "core_values",
    services: "services",
    projects: "projects",
    vacancy: "vacancy",
    vacancy_applications: "vacancy",
    news: "news",
    roles: "users_roles",
    users: "users_roles",
    subscribers: "subscribers",
    orders: "orders",
    contacts: "orders",
  };

  app.get("/api/admin/trash", requireAuth, async (req: AuthedRequest, res) => {
    const role = req.auth!.role;
    const allItems = await listSoftDeletedSummary();
    const visible = allItems.filter((item) => {
      const mod = ENTITY_MODULE_MAP[item.entity];
      return mod ? hasRolePermission(role, mod, "delete") || hasRolePermission(role, mod, "view") : false;
    });
    res.json({ items: visible });
  });

  app.post("/api/admin/restore", requireAuth, async (req: AuthedRequest, res) => {
    const entity = String(req.body?.entity || "");
    const id = String(req.body?.id || "");
    const mod = ENTITY_MODULE_MAP[entity];
    if (!mod || !hasRolePermission(req.auth!.role, mod, "delete")) {
      await recordAudit(req, {
        eventType: "PERMISSION_DENIED",
        action: `Denied restore of ${entity}/${id}`,
        target: { resourceType: entity, resourceId: id, label: `${entity}/${id}` },
        result: "failed",
        severity: "warning",
      });
      res.status(403).json({ error: "Permission denied to restore this item." });
      return;
    }
    const ok = await restoreSoftDeletedItem(entity, id);
    if (!ok) {
      res.status(404).json({ error: "Archived item not found." });
      return;
    }
    await recordAudit(req, {
      eventType: "RESTORE",
      action: `Restored soft-deleted ${entity} item (${id}) from Archive`,
      target: { resourceType: entity, resourceId: id, label: `${entity}/${id}` },
      result: "success",
    });
    res.json({ success: true, message: "Item restored successfully." });
  });

  app.delete("/api/admin/trash/:entity/:id", requireAuth, async (req: AuthedRequest, res) => {
    const entity = String(req.params.entity || "");
    const id = String(req.params.id || "");
    const mod = ENTITY_MODULE_MAP[entity];
    if (!mod || !hasRolePermission(req.auth!.role, mod, "delete")) {
      res.status(403).json({ error: "Permission denied to permanently delete this record." });
      return;
    }
    const result = await permanentlyDeleteSoftDeletedItem(entity, id);
    if (!result.deleted) {
      res.status(404).json({ error: result.reason || "Archived record not found or cannot be deleted." });
      return;
    }
    await recordAudit(req, {
      eventType: "PERMANENT_DELETE",
      action: `Permanently deleted record-only item ${entity}/${id}`,
      target: { resourceType: entity, resourceId: id, label: `${entity}/${id}` },
      result: "success",
      severity: "warning",
    });
    res.json({ success: true, message: "Archived record permanently deleted from table." });
  });

  app.delete("/api/admin/trash", requireAuth, async (req: AuthedRequest, res) => {
    if (req.auth!.role.slug !== "super_admin") {
      res.status(403).json({ error: "Only Super Admin can purge all archived records." });
      return;
    }
    const count = await purgeAllSoftDeletedItems();
    await recordAudit(req, {
      eventType: "PURGE_TRASH",
      action: `Purged ${count} archived records across database tables`,
      target: { resourceType: "archive_trash", label: `${count} records` },
      result: "success",
      severity: "critical",
    });
    res.json({ success: true, purgedCount: count, message: `Permanently deleted ${count} archived record(s).` });
  });

  // Ensure unmatched /api/* routes always return JSON (never fall back to index.html)
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Global Express JSON error handler for API & serverless resilience
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    console.error(`Server error on ${req.method} ${req.path}:`, err);
    if (res.headersSent) return;
    const errObj = err as { type?: string; status?: number };
    if (errObj?.type === "entity.parse.failed") {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    if (errObj?.type === "entity.too.large") {
      res.status(413).json({ error: "Request payload too large." });
      return;
    }
    const status = typeof errObj?.status === "number" && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500;
    res.status(status).json({ error: "Internal server error processing API request." });
  });

  return app;
}

export const app = createApp();
export default app;

// ==========================================
// STANDALONE DEV / NODE SERVER STARTUP
// ==========================================

async function startStandaloneServer() {
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  if (process.env.NODE_ENV !== "production") {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
      root: path.join(process.cwd(), "frontend"),
    });
    app.use(vite.middlewares);
    console.log("Vite dev server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "frontend", "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving production static assets from frontend/dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend server listening at http://0.0.0.0:${PORT}`);
  });
}

const isServerlessRuntime = Boolean(
  process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.VERCEL_REGION ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
);
const isDirectExecution =
  typeof require !== "undefined"
    ? require.main === module
    : Boolean(process.argv[1] && /(server\.(ts|js|cjs|mjs)|dist\/server\.cjs|backend\/server)/i.test(process.argv[1]));

if (!isServerlessRuntime && (isDirectExecution || process.env.START_STANDALONE_SERVER === "true")) {
  startStandaloneServer().catch((err) => {
    console.error("Failed to start backend server:", err);
    process.exit(1);
  });
}
