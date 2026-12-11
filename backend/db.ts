import fs from "fs";
import path from "path";
import crypto from "crypto";
import pg from "pg";
const { Pool } = pg;
import {
  createInitialSeed,
  RoleRecord,
  UserRecord,
  CoreServiceCard,
  PartnerRecord,
  ManagementMember,
  BenefitRecord,
  CoreValueRecord,
  ServiceCatalogItem,
  DetailedServiceSection,
  DeliveredProjectRecord,
  VacancyRecord,
  VacancyApplicationRecord,
  NewsPostRecord,
  ThemeSettingsRecord,
  SubscriberRecord,
  OrderRecord,
  ContactRecord,
  HeroSlideRecord,
  StatRecord,
  AuditLogRecord,
  PermissionKey,
  ALL_PERMISSIONS,
  PROJECT_CATEGORIES,
  normalizeLegacyProjectCategory,
  expandModules,
  normalizePermissions,
} from "./seedData.js";
import { NotificationDispatchRecord } from "./notifications.js";
import { hashPassword } from "./security.js";

export interface OtpChallengeRecord {
  id: string;
  userId: string;
  otpHash: string;
  attempts: number;
  expiresAt: string;
  createdAt: string;
}

export interface MediaAssetRecord {
  id: string;
  filename: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

interface DatabaseState {
  roles: RoleRecord[];
  users: UserRecord[];
  otpChallenges: OtpChallengeRecord[];
  coreServices: CoreServiceCard[];
  partners: PartnerRecord[];
  management: ManagementMember[];
  whyChoose: BenefitRecord[];
  coreValues: CoreValueRecord[];
  services: ServiceCatalogItem[];
  detailedServices: Record<string, DetailedServiceSection>;
  deliveredProjects: DeliveredProjectRecord[];
  vacancies: VacancyRecord[];
  vacancyApplications: VacancyApplicationRecord[];
  news: NewsPostRecord[];
  theme: ThemeSettingsRecord;
  heroSlides: HeroSlideRecord[];
  stats: StatRecord[];
  subscribers: SubscriberRecord[];
  orders: OrderRecord[];
  contacts: ContactRecord[];
  notificationLogs: NotificationDispatchRecord[];
  auditLogs: AuditLogRecord[];
  mediaAssets: MediaAssetRecord[];
}

function createDefaultSuperAdmin(overrideEmail?: string): UserRecord {
  const now = new Date().toISOString();
  const preferredEmail = (overrideEmail || process.env.DEFAULT_ADMIN_EMAIL || "enyewmekete65@gmail.com")
    .trim()
    .toLowerCase();
  return {
    id: "usr_superadmin_default",
    fullName: "Default Super Admin",
    username: "superadmin",
    email: preferredEmail,
    phone: "+251943305937",
    passwordHash: hashPassword("Admin@#1234"),
    roleId: "role_super_admin",
    otpEnabled: false,
    mustChangePassword: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "en-tech-data")
  : path.join(process.cwd(), "backend", "data");
const JSON_DB_PATH = path.join(DATA_DIR, "database.json");

let pgPool: pg.Pool | null = null;
let pgInitialized = false;
let pgInitPromise: Promise<void> | null = null;
let fileState: DatabaseState | null = null;

export function isPostgresEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getPgPool(): pg.Pool {
  if (!pgPool) {
    const connStr = (process.env.DATABASE_URL || "").trim().replace(/^['"]|['"]$/g, "");
    const sslMode = (process.env.PGSSLMODE || "").toLowerCase();
    let hostname = "";
    let urlSslMode = "";
    try {
      const parsed = new URL(connStr);
      hostname = parsed.hostname.toLowerCase();
      urlSslMode = (parsed.searchParams.get("sslmode") || "").toLowerCase();
    } catch {
      // Leave defaults if DATABASE_URL has non-standard formatting
    }

    const effectiveSsl = sslMode || urlSslMode;
    const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

    let sslConfig: false | { rejectUnauthorized: boolean };
    if (effectiveSsl === "disable") {
      sslConfig = false;
    } else if (effectiveSsl === "verify-full" || effectiveSsl === "verify-ca") {
      sslConfig = { rejectUnauthorized: true };
    } else if (effectiveSsl || !isLocalHost) {
      // Managed cloud Postgres (Neon, Supabase, Vercel Postgres, RDS, etc.) requires TLS
      sslConfig = { rejectUnauthorized: false };
    } else {
      sslConfig = false;
    }

    pgPool = new Pool({
      connectionString: connStr,
      ssl: sslConfig,
      max: process.env.VERCEL ? 3 : 10,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000,
    });

    pgPool.on("error", (err) => {
      console.error("PostgreSQL idle client error:", err);
    });
  }
  return pgPool;
}

function ensureFileState(): DatabaseState {
  if (fileState) return fileState;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(JSON_DB_PATH)) {
    try {
      const raw = fs.readFileSync(JSON_DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      const seed = createInitialSeed();
      const normalizedCategories =
        Array.isArray(parsed.theme?.projectCategories) && parsed.theme!.projectCategories.length > 0
          ? parsed.theme!.projectCategories
          : [...PROJECT_CATEGORIES];
      const mergedTheme: ThemeSettingsRecord = {
        ...seed.theme,
        ...(parsed.theme ?? {}),
        projectCategories: normalizedCategories,
      };
      const normalizedProjects = (parsed.deliveredProjects?.length ? parsed.deliveredProjects : seed.deliveredProjects).map((p) => {
        const mapped = normalizeLegacyProjectCategory(p.category);
        return {
          ...p,
          category: normalizedCategories.includes(p.category)
            ? p.category
            : normalizedCategories.includes(mapped)
              ? mapped
              : p.category,
        };
      });
      const normalizedVacancies = (parsed.vacancies?.length ? parsed.vacancies : seed.vacancies).map((v) => ({
        ...v,
        applyIn: (v.applyIn === "In Person" || v.applyIn === "Online"
          ? v.applyIn
          : v.vacancyType === "new"
            ? "Online"
            : "In Person") as "Online" | "In Person",
      }));

      let migrated = false;
      const sampleOnlineVac = seed.vacancies.find((v) => v.id === "vac_online_1");
      if (
        sampleOnlineVac &&
        normalizedVacancies.length > 0 &&
        !normalizedVacancies.some((v) => v.id === "vac_online_1") &&
        normalizedVacancies.every((v) => v.vacancyType === "past")
      ) {
        normalizedVacancies.unshift(sampleOnlineVac);
        migrated = true;
      }

      const loadedUsers = parsed.users ?? [];
      const hasDefaultUsername = loadedUsers.some(
        (u) => u.username.toLowerCase() === "superadmin" || u.id === "usr_superadmin_default"
      );
      if (!hasDefaultUsername) {
        const preferred = (process.env.DEFAULT_ADMIN_EMAIL || "enyewmekete65@gmail.com").trim().toLowerCase();
        const emailTaken = loadedUsers.some((u) => u.email.toLowerCase() === preferred);
        loadedUsers.unshift(createDefaultSuperAdmin(emailTaken ? "superadmin@entechsc.com" : preferred));
        migrated = true;
      }

      fileState = {
        roles: parsed.roles?.length ? parsed.roles : seed.roles,
        users: loadedUsers,
        otpChallenges: parsed.otpChallenges ?? [],
        coreServices: parsed.coreServices?.length ? parsed.coreServices : seed.coreServices,
        partners: parsed.partners?.length ? parsed.partners : seed.partners,
        management: parsed.management?.length ? parsed.management : seed.management,
        whyChoose: parsed.whyChoose?.length ? parsed.whyChoose : seed.whyChoose,
        coreValues: parsed.coreValues?.length ? parsed.coreValues : seed.coreValues,
        services: parsed.services?.length ? parsed.services : seed.services,
        detailedServices:
          parsed.detailedServices && Object.keys(parsed.detailedServices).length
            ? parsed.detailedServices
            : seed.detailedServices,
        deliveredProjects: normalizedProjects,
        vacancies: normalizedVacancies,
        vacancyApplications: parsed.vacancyApplications ?? [],
        news: parsed.news?.length ? parsed.news : seed.news,
        theme: mergedTheme,
        heroSlides: parsed.heroSlides?.length ? parsed.heroSlides : seed.heroSlides,
        stats: parsed.stats?.length ? parsed.stats : seed.stats,
        subscribers: parsed.subscribers ?? [],
        orders: parsed.orders ?? [],
        contacts: parsed.contacts ?? [],
        notificationLogs: parsed.notificationLogs ?? [],
        auditLogs: parsed.auditLogs ?? [],
        mediaAssets: parsed.mediaAssets ?? [],
      };
      if (migrated) {
        saveFileState();
      }
      return fileState;
    } catch (err) {
      console.warn("Re-initializing JSON database due to parse error:", err);
    }
  }

  const seed = createInitialSeed();
  fileState = {
    ...seed,
    users: [createDefaultSuperAdmin()],
    otpChallenges: [],
    vacancyApplications: [],
    subscribers: [],
    orders: [],
    contacts: [],
    notificationLogs: [],
    auditLogs: [],
    mediaAssets: [],
  };
  saveFileState();
  return fileState;
}

function saveFileState(): void {
  if (!fileState) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${JSON_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(fileState, null, 2), "utf8");
  fs.renameSync(tmpPath, JSON_DB_PATH);
}

async function ensurePgInitialized(): Promise<void> {
  if (!isPostgresEnabled() || pgInitialized) return;
  if (pgInitPromise) {
    await pgInitPromise;
    return;
  }
  pgInitPromise = runPgInit().catch((err) => {
    pgInitPromise = null;
    throw err;
  });
  await pgInitPromise;
}

async function runPgInit(): Promise<void> {
  const pool = getPgPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_system BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role_id TEXT NOT NULL REFERENCES roles(id),
      otp_enabled BOOLEAN NOT NULL DEFAULT true,
      must_change_password BOOLEAN NOT NULL DEFAULT true,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS otp_challenges (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      otp_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS site_sections (
      section_key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS service_orders (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      service_id TEXT NOT NULL,
      service_title TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      preferred_contact TEXT NOT NULL DEFAULT 'both',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id TEXT PRIMARY KEY,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      sender TEXT NOT NULL,
      subject TEXT NOT NULL,
      message_preview TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      uploaded_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      timestamp TIMESTAMPTZ NOT NULL,
      actor JSONB NOT NULL,
      action TEXT NOT NULL,
      target JSONB NOT NULL,
      source JSONB NOT NULL,
      result TEXT NOT NULL,
      metadata JSONB NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vacancy_applications (
      id TEXT PRIMARY KEY,
      vacancy_id TEXT NOT NULL,
      vacancy_title TEXT NOT NULL,
      vacancy_number TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      cv_asset_id TEXT NOT NULL,
      cv_filename TEXT NOT NULL,
      cv_mime_type TEXT NOT NULL,
      cv_size_bytes INTEGER NOT NULL,
      agreed_terms BOOLEAN NOT NULL DEFAULT true,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );

    ALTER TABLE roles ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    ALTER TABLE newsletter_subscribers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    ALTER TABLE service_orders ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    ALTER TABLE vacancy_applications ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
  `);

  const seed = createInitialSeed();

  for (const role of seed.roles) {
    await pool.query(
      `INSERT INTO roles (id, name, slug, description, permissions, is_system, created_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [role.id, role.name, role.slug, role.description, JSON.stringify(role.permissions), role.isSystem, role.createdAt]
    );
  }

  // Ensure Default Super Admin ('superadmin') exists in database
  const defaultAdminExists = await pool.query(
    `SELECT 1 FROM users WHERE LOWER(username) = 'superadmin' OR id = 'usr_superadmin_default' LIMIT 1`
  );
  if (defaultAdminExists.rows.length === 0) {
    const preferred = (process.env.DEFAULT_ADMIN_EMAIL || "enyewmekete65@gmail.com").trim().toLowerCase();
    const emailConflict = await pool.query(`SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1`, [preferred]);
    const defAdmin = createDefaultSuperAdmin(emailConflict.rows.length > 0 ? "superadmin@entechsc.com" : preferred);
    await pool.query(
      `INSERT INTO users (id, full_name, username, email, phone, password_hash, role_id, otp_enabled, must_change_password, is_active, created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $10, NULL)
       ON CONFLICT (username) DO NOTHING`,
      [
        defAdmin.id,
        defAdmin.fullName,
        defAdmin.username,
        defAdmin.email,
        defAdmin.phone,
        defAdmin.passwordHash,
        defAdmin.roleId,
        defAdmin.otpEnabled,
        defAdmin.mustChangePassword,
        defAdmin.createdAt,
      ]
    );
  }

  const sectionEntries: Array<[string, unknown]> = [
    ["coreServices", seed.coreServices],
    ["partners", seed.partners],
    ["management", seed.management],
    ["whyChoose", seed.whyChoose],
    ["coreValues", seed.coreValues],
    ["services", seed.services],
    ["detailedServices", seed.detailedServices],
    ["deliveredProjects", seed.deliveredProjects],
    ["vacancies", seed.vacancies],
    ["news", seed.news],
    ["theme", seed.theme],
    ["heroSlides", seed.heroSlides],
    ["stats", seed.stats],
  ];

  for (const [key, payload] of sectionEntries) {
    await pool.query(
      `INSERT INTO site_sections (section_key, payload)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (section_key) DO NOTHING`,
      [key, JSON.stringify(payload)]
    );
  }

  pgInitialized = true;
}

export async function checkDatabaseHealth(): Promise<{
  mode: "postgres" | "file_fallback";
  connected: boolean;
}> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query("SELECT 1");
    return { mode: "postgres", connected: true };
  }
  ensureFileState();
  return { mode: "file_fallback", connected: !process.env.VERCEL };
}

async function getSection<K extends keyof ReturnType<typeof createInitialSeed>>(
  key: K
): Promise<ReturnType<typeof createInitialSeed>[K]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query("SELECT payload FROM site_sections WHERE section_key = $1", [key]);
    if (res.rows[0]) {
      return res.rows[0].payload as ReturnType<typeof createInitialSeed>[K];
    }
    return createInitialSeed()[key];
  }
  const state = ensureFileState();
  return (state as unknown as Record<string, unknown>)[key as string] as ReturnType<typeof createInitialSeed>[K];
}

async function setSection<K extends keyof ReturnType<typeof createInitialSeed>>(
  key: K,
  payload: ReturnType<typeof createInitialSeed>[K]
): Promise<void> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO site_sections (section_key, payload, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (section_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [key, JSON.stringify(payload)]
    );
    return;
  }
  const state = ensureFileState();
  (state as unknown as Record<string, unknown>)[key as string] = payload;
  saveFileState();
}

export async function getPublicBootstrapData(includeUnpublishedNews = false) {
  const [
    coreServices,
    partners,
    management,
    whyChoose,
    coreValues,
    services,
    detailedServices,
    deliveredProjects,
    vacancies,
    news,
    theme,
    heroSlides,
    stats,
  ] = await Promise.all([
    getSection("coreServices"),
    getSection("partners"),
    getSection("management"),
    getSection("whyChoose"),
    getSection("coreValues"),
    getSection("services"),
    getSection("detailedServices"),
    getSection("deliveredProjects"),
    getSection("vacancies"),
    getSection("news"),
    getSection("theme"),
    getSection("heroSlides"),
    getSection("stats"),
  ]);

  const mergedTheme: ThemeSettingsRecord = {
    ...createInitialSeed().theme,
    ...(theme || {}),
    projectCategories:
      Array.isArray(theme?.projectCategories) && theme.projectCategories.length > 0
        ? theme.projectCategories
        : [...PROJECT_CATEGORIES],
  };

  const activeCore = coreServices.filter((x) => !x.deletedAt);
  const activePartners = partners.filter((x) => !x.deletedAt);
  const activeManagement = management.filter((x) => !x.deletedAt);
  const activeWhy = whyChoose.filter((x) => !x.deletedAt);
  const activeCoreValues = coreValues.filter((x) => !x.deletedAt);
  const activeServices = services.filter((x) => !x.deletedAt);
  const activeProjects = (deliveredProjects || [])
    .filter((x) => !x.deletedAt)
    .map((p) => {
      const mapped = normalizeLegacyProjectCategory(p.category);
      return {
        ...p,
        category: mergedTheme.projectCategories.includes(p.category)
          ? p.category
          : mergedTheme.projectCategories.includes(mapped)
            ? mapped
            : p.category,
      };
    });
  const activeVacancies = vacancies
    .filter((x) => !x.deletedAt)
    .map((v) => ({
      ...v,
      applyIn: (v.applyIn === "In Person" || v.applyIn === "Online"
        ? v.applyIn
        : v.vacancyType === "new"
          ? "Online"
          : "In Person") as "Online" | "In Person",
    }));
  const activeNews = news.filter((x) => !x.deletedAt);

  const activeHeroSlides = normalizeHeroSlides(heroSlides).filter((x) => !x.deletedAt);

  return {
    coreServices: [...activeCore].sort((a, b) => a.sortOrder - b.sortOrder),
    partners: activePartners,
    management: [...activeManagement].sort((a, b) => a.sortOrder - b.sortOrder),
    whyChoose: [...activeWhy].sort((a, b) => a.sortOrder - b.sortOrder),
    coreValues: [...activeCoreValues].sort((a, b) => a.sortOrder - b.sortOrder),
    services: activeServices,
    detailedServices,
    deliveredProjects: [...activeProjects].sort((a, b) => {
      if ((a.sortOrder ?? 999) !== (b.sortOrder ?? 999)) return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
      return new Date(b.deliveryDate || b.createdAt).getTime() - new Date(a.deliveryDate || a.createdAt).getTime();
    }),
    vacancies: activeVacancies,
    news: includeUnpublishedNews ? activeNews : activeNews.filter((n) => n.published),
    theme: mergedTheme,
    heroSlides: [...activeHeroSlides].sort((a, b) => (a.sortOrder ?? a.id) - (b.sortOrder ?? b.id)),
    stats,
  };
}

function normalizeHeroSlides(items: HeroSlideRecord[]): HeroSlideRecord[] {
  const defaultSlides = createInitialSeed().heroSlides;
  const fallbackImgMap = new Map(defaultSlides.map((s) => [s.id, s.imageUrl || "/assets/image/hero_slide1.jpg"]));
  const fallbackRouteMap = new Map(defaultSlides.map((s) => [s.id, s.actionRoute || "service-web"]));
  return (items || []).map((slide, idx) => ({
    ...slide,
    imageUrl: slide.imageUrl || fallbackImgMap.get(slide.id) || `/assets/image/hero_slide${(idx % 4) + 1}.jpg`,
    actionRoute: slide.actionRoute || fallbackRouteMap.get(slide.id) || "service-web",
    sortOrder: slide.sortOrder ?? idx + 1,
    deletedAt: slide.deletedAt ?? null,
  }));
}

function upgradeSystemRolePermissions(role: RoleRecord): PermissionKey[] {
  const normalized = normalizePermissions(role.permissions);
  if (role.slug === "super_admin") {
    return [...ALL_PERMISSIONS];
  }
  if (role.slug === "content_manager") {
    const extras: PermissionKey[] = [];
    if (!normalized.some((p) => p.startsWith("hero_section:"))) {
      extras.push(...expandModules(["hero_section"]));
    }
    if (!normalized.some((p) => p.startsWith("projects:"))) {
      extras.push(...expandModules(["projects"]));
    }
    if (extras.length > 0) {
      return Array.from(new Set([...normalized, ...extras]));
    }
  }
  if (role.slug === "editor") {
    if (!normalized.some((p) => p.startsWith("projects:"))) {
      return Array.from(new Set([...normalized, ...expandModules(["projects"], ["view", "create", "edit"])]));
    }
  }
  return normalized;
}

// --- Roles ---

export async function listRoles(includeDeleted = false): Promise<RoleRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, name, slug, description, permissions, is_system AS "isSystem", created_at AS "createdAt", deleted_at AS "deletedAt"
       FROM roles
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY is_system DESC, name ASC`
    );
    return res.rows.map((r) => ({
      ...r,
      permissions: upgradeSystemRolePermissions(r),
      createdAt: new Date(r.createdAt).toISOString(),
      deletedAt: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().roles.map((r) => ({
    ...r,
    permissions: upgradeSystemRolePermissions(r),
  }));
  return includeDeleted ? all : all.filter((r) => !r.deletedAt);
}

export async function getRoleById(id: string): Promise<RoleRecord | null> {
  const roles = await listRoles(false);
  return roles.find((r) => r.id === id) ?? null;
}

export async function createRole(input: {
  name: string;
  description: string;
  permissions: PermissionKey[];
}): Promise<RoleRecord> {
  const slug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const role: RoleRecord = {
    id: `role_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    slug: `${slug || "role"}_${Date.now().toString(36)}`,
    description: input.description.trim(),
    permissions: normalizePermissions(input.permissions),
    isSystem: false,
    createdAt: new Date().toISOString(),
    deletedAt: null,
  };

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO roles (id, name, slug, description, permissions, is_system, created_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, false, $6, NULL)`,
      [role.id, role.name, role.slug, role.description, JSON.stringify(role.permissions), role.createdAt]
    );
    return role;
  }

  const state = ensureFileState();
  state.roles.push(role);
  saveFileState();
  return role;
}

export async function updateRole(
  id: string,
  input: { name?: string; description?: string; permissions?: PermissionKey[] }
): Promise<RoleRecord | null> {
  const existing = await getRoleById(id);
  if (!existing) return null;

  const updated: RoleRecord = {
    ...existing,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    description: input.description !== undefined ? input.description.trim() : existing.description,
    permissions: input.permissions !== undefined ? normalizePermissions(input.permissions) : existing.permissions,
  };

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `UPDATE roles SET name = $2, description = $3, permissions = $4::jsonb WHERE id = $1 AND deleted_at IS NULL`,
      [id, updated.name, updated.description, JSON.stringify(updated.permissions)]
    );
    return updated;
  }

  const state = ensureFileState();
  state.roles = state.roles.map((r) => (r.id === id ? updated : r));
  saveFileState();
  return updated;
}

export async function deleteRole(id: string): Promise<{ deleted: boolean; reason?: string }> {
  const existing = await getRoleById(id);
  if (!existing) return { deleted: false, reason: "Role not found" };
  if (existing.isSystem) return { deleted: false, reason: "System roles cannot be deleted" };

  const activeUsers = await listUsers(false);
  if (activeUsers.some((u) => u.roleId === id)) {
    return { deleted: false, reason: "Cannot delete a role currently assigned to active users" };
  }

  const deletedAt = new Date().toISOString();

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(`UPDATE roles SET deleted_at = $2 WHERE id = $1`, [id, deletedAt]);
    return { deleted: true };
  }

  const state = ensureFileState();
  state.roles = state.roles.map((r) => (r.id === id ? { ...r, deletedAt } : r));
  saveFileState();
  return { deleted: true };
}

// --- Users ---

export async function hasAnySuperAdmin(): Promise<boolean> {
  const users = await listUsers(false);
  return users.some((u) => u.roleId === "role_super_admin" && u.isActive && !u.deletedAt);
}

export async function listUsers(includeDeleted = false): Promise<UserRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, full_name AS "fullName", username, email, phone, password_hash AS "passwordHash",
              role_id AS "roleId", otp_enabled AS "otpEnabled", must_change_password AS "mustChangePassword",
              is_active AS "isActive", created_at AS "createdAt", updated_at AS "updatedAt", deleted_at AS "deletedAt"
       FROM users
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY created_at DESC`
    );
    return res.rows.map((u) => ({
      ...u,
      createdAt: new Date(u.createdAt).toISOString(),
      updatedAt: new Date(u.updatedAt).toISOString(),
      deletedAt: u.deletedAt ? new Date(u.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().users;
  return includeDeleted ? all : all.filter((u) => !u.deletedAt);
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  const users = await listUsers(false);
  return users.find((u) => u.id === id) ?? null;
}

export async function getUserByUsernameOrEmail(identifier: string, includeDeleted = false): Promise<UserRecord | null> {
  const normalized = identifier.trim().toLowerCase();
  const users = await listUsers(includeDeleted);
  return (
    users.find(
      (u) => u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized
    ) ?? null
  );
}

export async function createUser(input: {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  passwordHash: string;
  roleId: string;
  otpEnabled: boolean;
  mustChangePassword: boolean;
}): Promise<UserRecord> {
  const now = new Date().toISOString();
  const user: UserRecord = {
    id: `usr_${crypto.randomUUID().slice(0, 10)}`,
    fullName: input.fullName.trim(),
    username: input.username.trim().toLowerCase(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    passwordHash: input.passwordHash,
    roleId: input.roleId,
    otpEnabled: input.otpEnabled,
    mustChangePassword: input.mustChangePassword,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO users (id, full_name, username, email, phone, password_hash, role_id, otp_enabled, must_change_password, is_active, created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $10, NULL)`,
      [
        user.id,
        user.fullName,
        user.username,
        user.email,
        user.phone,
        user.passwordHash,
        user.roleId,
        user.otpEnabled,
        user.mustChangePassword,
        user.createdAt,
      ]
    );
    return user;
  }

  const state = ensureFileState();
  state.users.unshift(user);
  saveFileState();
  return user;
}

export async function updateUser(
  id: string,
  patch: Partial<Pick<UserRecord, "fullName" | "email" | "phone" | "roleId" | "otpEnabled" | "isActive" | "mustChangePassword" | "passwordHash" | "deletedAt">>
): Promise<UserRecord | null> {
  const all = await listUsers(true);
  const existing = all.find((u) => u.id === id);
  if (!existing) return null;

  const updated: UserRecord = {
    ...existing,
    ...patch,
    email: patch.email !== undefined ? patch.email.trim().toLowerCase() : existing.email,
    fullName: patch.fullName !== undefined ? patch.fullName.trim() : existing.fullName,
    updatedAt: new Date().toISOString(),
  };

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `UPDATE users
       SET full_name = $2, email = $3, phone = $4, role_id = $5, otp_enabled = $6,
           is_active = $7, must_change_password = $8, password_hash = $9, updated_at = $10, deleted_at = $11
       WHERE id = $1`,
      [
        id,
        updated.fullName,
        updated.email,
        updated.phone,
        updated.roleId,
        updated.otpEnabled,
        updated.isActive,
        updated.mustChangePassword,
        updated.passwordHash,
        updated.updatedAt,
        updated.deletedAt ?? null,
      ]
    );
    return updated;
  }

  const state = ensureFileState();
  state.users = state.users.map((u) => (u.id === id ? updated : u));
  saveFileState();
  return updated;
}

export async function deleteUser(id: string): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE users SET deleted_at = $2, is_active = false, updated_at = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, deletedAt]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let changed = false;
  state.users = state.users.map((u) => {
    if (u.id === id && !u.deletedAt) {
      changed = true;
      return { ...u, deletedAt, isActive: false, updatedAt: deletedAt };
    }
    return u;
  });
  if (changed) saveFileState();
  return changed;
}

// --- OTP Challenges ---

export async function createOtpChallenge(challenge: OtpChallengeRecord): Promise<void> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(`DELETE FROM otp_challenges WHERE user_id = $1 OR expires_at < NOW()`, [
      challenge.userId,
    ]);
    await getPgPool().query(
      `INSERT INTO otp_challenges (id, user_id, otp_hash, attempts, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        challenge.id,
        challenge.userId,
        challenge.otpHash,
        challenge.attempts,
        challenge.expiresAt,
        challenge.createdAt,
      ]
    );
    return;
  }

  const state = ensureFileState();
  const nowMs = Date.now();
  state.otpChallenges = state.otpChallenges.filter(
    (c) => c.userId !== challenge.userId && new Date(c.expiresAt).getTime() > nowMs
  );
  state.otpChallenges.push(challenge);
  saveFileState();
}

export async function getOtpChallenge(id: string): Promise<OtpChallengeRecord | null> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, user_id AS "userId", otp_hash AS "otpHash", attempts, expires_at AS "expiresAt", created_at AS "createdAt"
       FROM otp_challenges WHERE id = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    return {
      ...res.rows[0],
      expiresAt: new Date(res.rows[0].expiresAt).toISOString(),
      createdAt: new Date(res.rows[0].createdAt).toISOString(),
    };
  }
  return ensureFileState().otpChallenges.find((c) => c.id === id) ?? null;
}

export async function incrementOtpAttempts(id: string): Promise<void> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(`UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1`, [id]);
    return;
  }
  const state = ensureFileState();
  state.otpChallenges = state.otpChallenges.map((c) =>
    c.id === id ? { ...c, attempts: c.attempts + 1 } : c
  );
  saveFileState();
}

export async function deleteOtpChallenge(id: string): Promise<void> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(`DELETE FROM otp_challenges WHERE id = $1`, [id]);
    return;
  }
  const state = ensureFileState();
  state.otpChallenges = state.otpChallenges.filter((c) => c.id !== id);
  saveFileState();
}

// --- Section CRUD helpers ---

export async function saveCoreServices(items: CoreServiceCard[]) {
  await setSection("coreServices", items);
}
export async function getCoreServices() {
  return getSection("coreServices");
}

export async function savePartners(items: PartnerRecord[]) {
  await setSection("partners", items);
}
export async function getPartners() {
  return getSection("partners");
}

export async function saveManagement(items: ManagementMember[]) {
  await setSection("management", items);
}
export async function getManagement() {
  return getSection("management");
}

export async function saveWhyChoose(items: BenefitRecord[]) {
  await setSection("whyChoose", items);
}
export async function getWhyChoose() {
  return getSection("whyChoose");
}

export async function saveCoreValues(items: CoreValueRecord[]) {
  await setSection("coreValues", items);
}
export async function getCoreValues() {
  return getSection("coreValues");
}

export async function saveServices(items: ServiceCatalogItem[]) {
  await setSection("services", items);
}
export async function getServices() {
  return getSection("services");
}

export async function saveDetailedServices(map: Record<string, DetailedServiceSection>) {
  await setSection("detailedServices", map);
}
export async function getDetailedServices() {
  return getSection("detailedServices");
}

export async function saveDeliveredProjects(items: DeliveredProjectRecord[]) {
  await setSection("deliveredProjects", items);
}
export async function getDeliveredProjects() {
  return getSection("deliveredProjects");
}

export async function saveVacancies(items: VacancyRecord[]) {
  await setSection("vacancies", items);
}
export async function getVacancies() {
  return getSection("vacancies");
}

export async function saveNews(items: NewsPostRecord[]) {
  await setSection("news", items);
}
export async function getNews() {
  return getSection("news");
}

export async function saveHeroSlides(items: HeroSlideRecord[]) {
  await setSection("heroSlides", items);
}
export async function getHeroSlides(): Promise<HeroSlideRecord[]> {
  const items = await getSection("heroSlides");
  return normalizeHeroSlides(items);
}

export async function saveTheme(theme: ThemeSettingsRecord) {
  await setSection("theme", theme);
}
export async function getTheme(): Promise<ThemeSettingsRecord> {
  const saved = await getSection("theme");
  const cats =
    Array.isArray(saved?.projectCategories) && saved.projectCategories.length > 0
      ? saved.projectCategories
      : [...PROJECT_CATEGORIES];
  return {
    ...createInitialSeed().theme,
    ...(saved || {}),
    projectCategories: cats,
  };
}

// --- Newsletter Subscribers (Strict once-only per email) ---

export async function addSubscriber(
  rawEmail: string
): Promise<{ ok: true; subscriber: SubscriberRecord } | { ok: false; duplicate: true }> {
  const email = rawEmail.trim().toLowerCase();

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const existing = await getPgPool().query(
      `SELECT id FROM newsletter_subscribers WHERE LOWER(email) = $1`,
      [email]
    );
    if (existing.rows.length > 0) {
      return { ok: false, duplicate: true };
    }
    const sub: SubscriberRecord = {
      id: `sub_${crypto.randomUUID().slice(0, 10)}`,
      email,
      subscribedAt: new Date().toISOString(),
    };
    await getPgPool().query(
      `INSERT INTO newsletter_subscribers (id, email, subscribed_at) VALUES ($1, $2, $3)`,
      [sub.id, sub.email, sub.subscribedAt]
    );
    return { ok: true, subscriber: sub };
  }

  const state = ensureFileState();
  if (state.subscribers.some((s) => s.email.toLowerCase() === email)) {
    return { ok: false, duplicate: true };
  }
  const sub: SubscriberRecord = {
    id: `sub_${crypto.randomUUID().slice(0, 10)}`,
    email,
    subscribedAt: new Date().toISOString(),
  };
  state.subscribers.unshift(sub);
  saveFileState();
  return { ok: true, subscriber: sub };
}

export async function listSubscribers(includeDeleted = false): Promise<SubscriberRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, email, subscribed_at AS "subscribedAt", deleted_at AS "deletedAt"
       FROM newsletter_subscribers
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY subscribed_at DESC`
    );
    return res.rows.map((r) => ({
      ...r,
      subscribedAt: new Date(r.subscribedAt).toISOString(),
      deletedAt: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().subscribers;
  return includeDeleted ? all : all.filter((s) => !s.deletedAt);
}

export async function deleteSubscriber(id: string): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE newsletter_subscribers SET deleted_at = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, deletedAt]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let changed = false;
  state.subscribers = state.subscribers.map((s) => {
    if (s.id === id && !s.deletedAt) {
      changed = true;
      return { ...s, deletedAt };
    }
    return s;
  });
  if (changed) saveFileState();
  return changed;
}

// --- Orders & Contacts ---

export async function createOrder(input: Omit<OrderRecord, "id" | "status" | "createdAt">): Promise<OrderRecord> {
  const record: OrderRecord = {
    ...input,
    id: `ord_${crypto.randomUUID().slice(0, 10)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
    deletedAt: null,
  };
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO service_orders (id, full_name, email, phone, service_id, service_title, details, preferred_contact, status, created_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NULL)`,
      [
        record.id,
        record.fullName,
        record.email,
        record.phone,
        record.serviceId,
        record.serviceTitle,
        record.details,
        record.preferredContact,
        record.status,
        record.createdAt,
      ]
    );
    return record;
  }
  const state = ensureFileState();
  state.orders.unshift(record);
  saveFileState();
  return record;
}

export async function listOrders(includeDeleted = false): Promise<OrderRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, full_name AS "fullName", email, phone, service_id AS "serviceId",
              service_title AS "serviceTitle", details, preferred_contact AS "preferredContact",
              status, created_at AS "createdAt", deleted_at AS "deletedAt"
       FROM service_orders
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY created_at DESC`
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
      deletedAt: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().orders;
  return includeDeleted ? all : all.filter((o) => !o.deletedAt);
}

export async function updateOrderStatus(id: string, status: OrderRecord["status"]): Promise<boolean> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE service_orders SET status = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, status]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let found = false;
  state.orders = state.orders.map((o) => {
    if (o.id === id && !o.deletedAt) {
      found = true;
      return { ...o, status };
    }
    return o;
  });
  saveFileState();
  return found;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE service_orders SET deleted_at = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, deletedAt]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let changed = false;
  state.orders = state.orders.map((o) => {
    if (o.id === id && !o.deletedAt) {
      changed = true;
      return { ...o, deletedAt };
    }
    return o;
  });
  if (changed) saveFileState();
  return changed;
}

export async function createContactMessage(
  input: Omit<ContactRecord, "id" | "status" | "createdAt">
): Promise<ContactRecord> {
  const record: ContactRecord = {
    ...input,
    id: `msg_${crypto.randomUUID().slice(0, 10)}`,
    status: "new",
    createdAt: new Date().toISOString(),
    deletedAt: null,
  };
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO contact_messages (id, name, email, phone, message, status, created_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NULL)`,
      [record.id, record.name, record.email, record.phone, record.message, record.status, record.createdAt]
    );
    return record;
  }
  const state = ensureFileState();
  state.contacts.unshift(record);
  saveFileState();
  return record;
}

export async function listContactMessages(includeDeleted = false): Promise<ContactRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, name, email, phone, message, status, created_at AS "createdAt", deleted_at AS "deletedAt"
       FROM contact_messages
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY created_at DESC`
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
      deletedAt: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().contacts;
  return includeDeleted ? all : all.filter((c) => !c.deletedAt);
}

export async function updateContactStatus(id: string, status: ContactRecord["status"]): Promise<boolean> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE contact_messages SET status = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, status]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let found = false;
  state.contacts = state.contacts.map((c) => {
    if (c.id === id && !c.deletedAt) {
      found = true;
      return { ...c, status };
    }
    return c;
  });
  saveFileState();
  return found;
}

export async function deleteContactMessage(id: string): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE contact_messages SET deleted_at = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, deletedAt]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let changed = false;
  state.contacts = state.contacts.map((c) => {
    if (c.id === id && !c.deletedAt) {
      changed = true;
      return { ...c, deletedAt };
    }
    return c;
  });
  if (changed) saveFileState();
  return changed;
}

// --- Vacancy Online Applications ---

export async function createVacancyApplication(
  input: Omit<VacancyApplicationRecord, "id" | "status" | "createdAt" | "deletedAt">
): Promise<VacancyApplicationRecord> {
  const record: VacancyApplicationRecord = {
    ...input,
    id: `vapp_${crypto.randomUUID().slice(0, 10)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
    deletedAt: null,
  };
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO vacancy_applications (
        id, vacancy_id, vacancy_title, vacancy_number, full_name, email, phone,
        cv_asset_id, cv_filename, cv_mime_type, cv_size_bytes, agreed_terms, status, created_at, deleted_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NULL)`,
      [
        record.id,
        record.vacancyId,
        record.vacancyTitle,
        record.vacancyNumber,
        record.fullName,
        record.email,
        record.phone,
        record.cvAssetId,
        record.cvFilename,
        record.cvMimeType,
        record.cvSizeBytes,
        record.agreedTerms,
        record.status,
        record.createdAt,
      ]
    );
    return record;
  }
  const state = ensureFileState();
  state.vacancyApplications.unshift(record);
  saveFileState();
  return record;
}

export async function listVacancyApplications(includeDeleted = false): Promise<VacancyApplicationRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, vacancy_id AS "vacancyId", vacancy_title AS "vacancyTitle", vacancy_number AS "vacancyNumber",
              full_name AS "fullName", email, phone, cv_asset_id AS "cvAssetId", cv_filename AS "cvFilename",
              cv_mime_type AS "cvMimeType", cv_size_bytes AS "cvSizeBytes", agreed_terms AS "agreedTerms",
              status, created_at AS "createdAt", deleted_at AS "deletedAt"
       FROM vacancy_applications
       ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
       ORDER BY created_at DESC`
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
      deletedAt: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
    }));
  }
  const all = ensureFileState().vacancyApplications || [];
  return includeDeleted ? all : all.filter((a) => !a.deletedAt);
}

export async function updateVacancyApplicationStatus(
  id: string,
  status: VacancyApplicationRecord["status"]
): Promise<boolean> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE vacancy_applications SET status = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, status]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let found = false;
  state.vacancyApplications = (state.vacancyApplications || []).map((a) => {
    if (a.id === id && !a.deletedAt) {
      found = true;
      return { ...a, status };
    }
    return a;
  });
  if (found) saveFileState();
  return found;
}

export async function deleteVacancyApplication(id: string): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `UPDATE vacancy_applications SET deleted_at = $2 WHERE id = $1 AND deleted_at IS NULL`,
      [id, deletedAt]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const state = ensureFileState();
  let changed = false;
  state.vacancyApplications = (state.vacancyApplications || []).map((a) => {
    if (a.id === id && !a.deletedAt) {
      changed = true;
      return { ...a, deletedAt };
    }
    return a;
  });
  if (changed) saveFileState();
  return changed;
}

// --- Archived / Soft-Deleted Lookup, Restore & Record-Only Permanent Delete ---

export async function listSoftDeletedSummary() {
  const [
    heroSlides,
    coreServices,
    partners,
    management,
    whyChoose,
    coreValues,
    services,
    deliveredProjects,
    vacancies,
    vacancyApplications,
    news,
    roles,
    users,
    subscribers,
    orders,
    contacts,
  ] = await Promise.all([
    getHeroSlides(),
    getCoreServices(),
    getPartners(),
    getManagement(),
    getWhyChoose(),
    getCoreValues(),
    getServices(),
    getDeliveredProjects(),
    getVacancies(),
    listVacancyApplications(true),
    getNews(),
    listRoles(true),
    listUsers(true),
    listSubscribers(true),
    listOrders(true),
    listContactMessages(true),
  ]);

  const items: Array<{ entity: string; id: string; label: string; deletedAt: string }> = [];
  const push = (entity: string, arr: Array<{ id?: string | number; deletedAt?: string | null }>, getLabel: (x: any) => string) => {
    for (const item of arr) {
      if (item.deletedAt) {
        items.push({ entity, id: String(item.id || ""), label: getLabel(item), deletedAt: item.deletedAt });
      }
    }
  };

  push("hero_section", heroSlides, (x) => x.title);
  push("core_services", coreServices, (x) => x.title);
  push("partners", partners, (x) => x.name);
  push("management", management, (x) => `${x.name} (${x.role})`);
  push("why_choose", whyChoose, (x) => x.title);
  push("core_values", coreValues, (x) => x.title);
  push("services", services, (x) => x.title);
  push("projects", deliveredProjects || [], (x) => `${x.projectTitle} — ${x.companyName}`);
  push("vacancy", vacancies, (x) => `${x.title} (${x.vacancyNumber})`);
  push("vacancy_applications", vacancyApplications, (x) => `${x.fullName} — ${x.vacancyTitle}`);
  push("news", news, (x) => x.title);
  push("roles", roles, (x) => x.name);
  push("users", users, (x) => `${x.fullName} (@${x.username})`);
  push("subscribers", subscribers, (x) => x.email);
  push("orders", orders, (x) => `${x.serviceTitle} — ${x.fullName}`);
  push("contacts", contacts, (x) => `${x.name} (${x.email})`);

  return items.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
}

export async function restoreSoftDeletedItem(entity: string, id: string): Promise<boolean> {
  const clearInSection = async (
    getter: () => Promise<any[]>,
    saver: (items: any[]) => Promise<void>
  ) => {
    const all = await getter();
    let found = false;
    const next = all.map((item) => {
      if (String(item.id ?? item.slug) === id && item.deletedAt) {
        found = true;
        return { ...item, deletedAt: null };
      }
      return item;
    });
    if (found) await saver(next);
    return found;
  };

  switch (entity) {
    case "hero_section":
      return clearInSection(getHeroSlides, saveHeroSlides);
    case "core_services":
      return clearInSection(getCoreServices, saveCoreServices);
    case "partners":
      return clearInSection(getPartners, savePartners);
    case "management":
      return clearInSection(getManagement, saveManagement);
    case "why_choose":
      return clearInSection(getWhyChoose, saveWhyChoose);
    case "core_values":
      return clearInSection(getCoreValues, saveCoreValues);
    case "services":
      return clearInSection(getServices, saveServices);
    case "projects":
      return clearInSection(getDeliveredProjects, saveDeliveredProjects);
    case "vacancy":
      return clearInSection(getVacancies, saveVacancies);
    case "vacancy_applications": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(`UPDATE vacancy_applications SET deleted_at = NULL WHERE id = $1`, [id]);
        return (res.rowCount ?? 0) > 0;
      }
      const state = ensureFileState();
      let found = false;
      state.vacancyApplications = (state.vacancyApplications || []).map((a) => {
        if (a.id === id && a.deletedAt) {
          found = true;
          return { ...a, deletedAt: null };
        }
        return a;
      });
      if (found) saveFileState();
      return found;
    }
    case "news":
      return clearInSection(getNews, saveNews);
    case "roles": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(`UPDATE roles SET deleted_at = NULL WHERE id = $1`, [id]);
        return (res.rowCount ?? 0) > 0;
      }
      const state = ensureFileState();
      let found = false;
      state.roles = state.roles.map((r) => {
        if (r.id === id && r.deletedAt) {
          found = true;
          return { ...r, deletedAt: null };
        }
        return r;
      });
      if (found) saveFileState();
      return found;
    }
    case "users": {
      const updated = await updateUser(id, { deletedAt: null, isActive: true });
      return Boolean(updated);
    }
    case "subscribers": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(`UPDATE newsletter_subscribers SET deleted_at = NULL WHERE id = $1`, [id]);
        return (res.rowCount ?? 0) > 0;
      }
      const state = ensureFileState();
      let found = false;
      state.subscribers = state.subscribers.map((s) => {
        if (s.id === id && s.deletedAt) {
          found = true;
          return { ...s, deletedAt: null };
        }
        return s;
      });
      if (found) saveFileState();
      return found;
    }
    case "orders": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(`UPDATE service_orders SET deleted_at = NULL WHERE id = $1`, [id]);
        return (res.rowCount ?? 0) > 0;
      }
      const state = ensureFileState();
      let found = false;
      state.orders = state.orders.map((o) => {
        if (o.id === id && o.deletedAt) {
          found = true;
          return { ...o, deletedAt: null };
        }
        return o;
      });
      if (found) saveFileState();
      return found;
    }
    case "contacts": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(`UPDATE contact_messages SET deleted_at = NULL WHERE id = $1`, [id]);
        return (res.rowCount ?? 0) > 0;
      }
      const state = ensureFileState();
      let found = false;
      state.contacts = state.contacts.map((c) => {
        if (c.id === id && c.deletedAt) {
          found = true;
          return { ...c, deletedAt: null };
        }
        return c;
      });
      if (found) saveFileState();
      return found;
    }
    default:
      return false;
  }
}

export async function permanentlyDeleteSoftDeletedItem(
  entity: string,
  id: string
): Promise<{ deleted: boolean; reason?: string }> {
  const removeFromSection = async (
    getter: () => Promise<any[]>,
    saver: (items: any[]) => Promise<void>
  ) => {
    const all = await getter();
    const target = all.find((item) => String(item.id ?? item.slug) === id && Boolean(item.deletedAt));
    if (!target) return { deleted: false, reason: "Archived record not found" };
    const next = all.filter((item) => String(item.id ?? item.slug) !== id || !item.deletedAt);
    await saver(next);
    return { deleted: true };
  };

  switch (entity) {
    case "hero_section":
      return removeFromSection(getHeroSlides, saveHeroSlides);
    case "core_services":
      return removeFromSection(getCoreServices, saveCoreServices);
    case "partners":
      return removeFromSection(getPartners, savePartners);
    case "management":
      return removeFromSection(getManagement, saveManagement);
    case "why_choose":
      return removeFromSection(getWhyChoose, saveWhyChoose);
    case "core_values":
      return removeFromSection(getCoreValues, saveCoreValues);
    case "services":
      return removeFromSection(getServices, saveServices);
    case "projects":
      return removeFromSection(getDeliveredProjects, saveDeliveredProjects);
    case "vacancy":
      return removeFromSection(getVacancies, saveVacancies);
    case "news":
      return removeFromSection(getNews, saveNews);
    case "vacancy_applications": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM vacancy_applications WHERE id = $1 AND deleted_at IS NOT NULL`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = (state.vacancyApplications || []).length;
      state.vacancyApplications = (state.vacancyApplications || []).filter((a) => !(a.id === id && a.deletedAt));
      const changed = state.vacancyApplications.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    case "roles": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM roles WHERE id = $1 AND deleted_at IS NOT NULL AND is_system = false`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = state.roles.length;
      state.roles = state.roles.filter((r) => !(r.id === id && r.deletedAt && !r.isSystem));
      const changed = state.roles.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    case "users": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM users WHERE id = $1 AND deleted_at IS NOT NULL`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = state.users.length;
      state.users = state.users.filter((u) => !(u.id === id && u.deletedAt));
      const changed = state.users.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    case "subscribers": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM newsletter_subscribers WHERE id = $1 AND deleted_at IS NOT NULL`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = state.subscribers.length;
      state.subscribers = state.subscribers.filter((s) => !(s.id === id && s.deletedAt));
      const changed = state.subscribers.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    case "orders": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM service_orders WHERE id = $1 AND deleted_at IS NOT NULL`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = state.orders.length;
      state.orders = state.orders.filter((o) => !(o.id === id && o.deletedAt));
      const changed = state.orders.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    case "contacts": {
      if (isPostgresEnabled()) {
        await ensurePgInitialized();
        const res = await getPgPool().query(
          `DELETE FROM contact_messages WHERE id = $1 AND deleted_at IS NOT NULL`,
          [id]
        );
        return { deleted: (res.rowCount ?? 0) > 0 };
      }
      const state = ensureFileState();
      const before = state.contacts.length;
      state.contacts = state.contacts.filter((c) => !(c.id === id && c.deletedAt));
      const changed = state.contacts.length < before;
      if (changed) saveFileState();
      return { deleted: changed };
    }
    default:
      return { deleted: false, reason: "Unknown entity type" };
  }
}

export async function purgeAllSoftDeletedItems(): Promise<number> {
  const archived = await listSoftDeletedSummary();
  let purgedCount = 0;
  for (const item of archived) {
    const res = await permanentlyDeleteSoftDeletedItem(item.entity, item.id);
    if (res.deleted) purgedCount++;
  }
  return purgedCount;
}

// --- Notification Logs ---

export async function addNotificationLogs(logs: NotificationDispatchRecord[]): Promise<void> {
  if (logs.length === 0) return;
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    for (const log of logs) {
      await getPgPool().query(
        `INSERT INTO notification_logs (id, channel, recipient, sender, subject, message_preview, status, error, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          log.id,
          log.channel,
          log.recipient,
          log.sender,
          log.subject,
          log.messagePreview,
          log.status,
          log.error ?? null,
          log.createdAt,
        ]
      );
    }
    return;
  }
  const state = ensureFileState();
  state.notificationLogs = [...logs, ...state.notificationLogs].slice(0, 200);
  saveFileState();
}

export async function listNotificationLogs(): Promise<NotificationDispatchRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, channel, recipient, sender, subject, message_preview AS "messagePreview",
              status, error, created_at AS "createdAt"
       FROM notification_logs ORDER BY created_at DESC LIMIT 100`
    );
    return res.rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() }));
  }
  return ensureFileState().notificationLogs;
}

// --- Audit Logs ---

export async function addAuditLog(entry: AuditLogRecord): Promise<void> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO audit_logs (id, event_type, timestamp, actor, action, target, source, result, metadata)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6::jsonb, $7::jsonb, $8, $9::jsonb)`,
      [
        entry.id,
        entry.eventType,
        entry.timestamp,
        JSON.stringify(entry.actor),
        entry.action,
        JSON.stringify(entry.target),
        JSON.stringify(entry.source),
        entry.result,
        JSON.stringify(entry.metadata),
      ]
    );
    return;
  }
  const state = ensureFileState();
  state.auditLogs = [entry, ...(state.auditLogs || [])].slice(0, 1500);
  saveFileState();
}

export async function listAuditLogs(): Promise<AuditLogRecord[]> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, event_type AS "eventType", timestamp, actor, action, target, source, result, metadata
       FROM audit_logs ORDER BY timestamp DESC LIMIT 500`
    );
    return res.rows.map((r) => ({
      ...r,
      timestamp: new Date(r.timestamp).toISOString(),
    }));
  }
  return ensureFileState().auditLogs || [];
}

// --- Database Media Assets (Uploaded Images) ---

export async function saveMediaAsset(input: {
  filename: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
  uploadedBy: string;
}): Promise<MediaAssetRecord> {
  const record: MediaAssetRecord = {
    id: `med_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
    filename: input.filename,
    mimeType: input.mimeType,
    dataBase64: input.dataBase64,
    sizeBytes: input.sizeBytes,
    uploadedBy: input.uploadedBy,
    createdAt: new Date().toISOString(),
  };

  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    await getPgPool().query(
      `INSERT INTO media_assets (id, filename, mime_type, data_base64, size_bytes, uploaded_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [record.id, record.filename, record.mimeType, record.dataBase64, record.sizeBytes, record.uploadedBy, record.createdAt]
    );
    return record;
  }

  const state = ensureFileState();
  state.mediaAssets.unshift(record);
  saveFileState();
  return record;
}

export async function getMediaAssetById(id: string): Promise<MediaAssetRecord | null> {
  if (isPostgresEnabled()) {
    await ensurePgInitialized();
    const res = await getPgPool().query(
      `SELECT id, filename, mime_type AS "mimeType", data_base64 AS "dataBase64",
              size_bytes AS "sizeBytes", uploaded_by AS "uploadedBy", created_at AS "createdAt"
       FROM media_assets WHERE id = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    return { ...res.rows[0], createdAt: new Date(res.rows[0].createdAt).toISOString() };
  }
  return ensureFileState().mediaAssets.find((m) => m.id === id) ?? null;
}

