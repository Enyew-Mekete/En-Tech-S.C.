import React, { useState, useEffect, useCallback, useRef, FormEvent } from "react";
import {
  Shield,
  Users,
  Layers,
  Award,
  Briefcase,
  Newspaper,
  Palette,
  Mail,
  ShoppingBag,
  Plus,
  Trash2,
  Edit3,
  KeyRound,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Lock,
  Send,
  Globe,
  Heart,
  FileText,
  X,
  RotateCcw,
  Archive,
  Calendar,
  AlertTriangle,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Search,
  Bell,
  Sun,
  Moon,
  Settings,
  Building2,
  ShieldCheck,
  Menu,
  ExternalLink,
  Save,
  Sparkles,
  Activity,
  Copy,
  Image as ImageIcon,
  Eye,
  FolderCheck,
  Download,
  Database,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSiteData, resolveAssetUrl } from "../context/SiteDataContext";
import {
  AuthUser,
  RoleItem,
  PermissionModule,
  PermissionAction,
  HeroSlide,
  CoreServiceCard,
  PartnerItem,
  TeamMember,
  BenefitItem,
  CoreValueItem,
  DeliveredProjectItem,
  PROJECT_CATEGORIES,
  GRAPHICS_PROJECT_SUBCATEGORIES,
  VacancyItem,
  VacancyApplicationItem,
  NewsPost,
  ThemeSettings,
  AuditLogItem,
  SmtpDiagnostics,
} from "../types";
import PasswordStrengthMeter, { evaluatePasswordRules } from "./PasswordStrengthMeter";
import ImageInputField from "./ImageInputField";
import RecordPagination, { useRecordPagination } from "./RecordPagination";

const ALL_MODULES: PermissionModule[] = [
  "hero_section",
  "core_services",
  "partners",
  "management",
  "why_choose",
  "core_values",
  "services",
  "projects",
  "vacancy",
  "theme",
  "news",
  "subscribers",
  "orders",
  "users_roles",
];

const ALL_ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete"];

const PERMISSION_LABELS: Record<PermissionModule, string> = {
  hero_section: "Hero Section & Slides",
  core_services: "Our Core Services",
  partners: "Our Technology Partners",
  management: "Meet Our Management",
  why_choose: "Why Choose En-Tech S.C",
  core_values: "Our Core Values",
  services: "Services & Details",
  projects: "Delivered Projects",
  vacancy: "Vacancy",
  theme: "Theme & System Settings",
  news: "News Posts",
  subscribers: "Newsletter Subscribers",
  orders: "Orders & Contact Messages",
  users_roles: "Users, Roles & OTP Control",
};

const CONTENT_TABS: Array<{ key: AdminTab; label: string; module: PermissionModule; icon: any }> = [
  { key: "hero_section", label: "Hero Section", module: "hero_section", icon: ImageIcon },
  { key: "core_services", label: "Our Core Services", module: "core_services", icon: Layers },
  { key: "partners", label: "Technology Partners", module: "partners", icon: Globe },
  { key: "management", label: "Management Team", module: "management", icon: Users },
  { key: "why_choose", label: "Why Choose Us", module: "why_choose", icon: Award },
  { key: "core_values", label: "Core Values", module: "core_values", icon: Heart },
  { key: "services", label: "Services & Pages", module: "services", icon: FileText },
  { key: "projects", label: "Delivered Projects", module: "projects", icon: FolderCheck },
];

const PRIMARY_SWATCHES = ["#0C4D69", "#2563EB", "#0284C7", "#059669", "#4F46E5", "#D97706"];
const CARD_BORDER_SWATCHES = ["#E2E8F0", "#CBD5E1", "#93C5FD", "#0C4D69", "#10B981", "#F59E0B"];
const DARK_BORDER_SWATCHES = ["#FAEA07", "#22D3EE", "#38BDF8", "#A3E635", "#FBBF24", "#475569"];

function normalizePermissionsForUI(raw: string[]): string[] {
  const result = new Set<string>();
  for (const item of raw || []) {
    if (item.includes(":")) {
      result.add(item);
    } else if (ALL_MODULES.includes(item as PermissionModule)) {
      for (const act of ALL_ACTIONS) {
        result.add(`${item}:${act}`);
      }
    }
  }
  return Array.from(result);
}

function toDateInputValue(val?: string): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const cleaned = trimmed.replace(/\s*\(Passed\)\s*$/i, "").replace(/\s+at\s+.*$/i, "");
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return "";
}

function formatReadableDate(val?: string): string {
  if (!val) return "Not set";
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  return trimmed;
}

function getInitials(name?: string): string {
  if (!name) return "ET";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function isValidHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

type AdminTab =
  | "dashboard"
  | "hero_section"
  | "core_services"
  | "partners"
  | "management"
  | "why_choose"
  | "core_values"
  | "services"
  | "projects"
  | "vacancy"
  | "news"
  | "orders"
  | "subscribers"
  | "roles"
  | "users"
  | "audit_logs"
  | "trash"
  | "settings";

type SettingsSection = "company" | "theme" | "security" | "password";

type ModalKey =
  | null
  | "hero_slide"
  | "core_service"
  | "partner"
  | "management"
  | "why_choose"
  | "core_value"
  | "service"
  | "service_detail"
  | "project"
  | "vacancy"
  | "news"
  | "user"
  | "role";

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  tone: "danger" | "primary";
  onConfirm: () => Promise<void>;
}

interface TrashSummaryItem {
  entity: string;
  id: string;
  label: string;
  deletedAt: string;
}

const TAB_TITLES: Record<AdminTab, string> = {
  dashboard: "Executive Dashboard",
  hero_section: "Hero Section Slides",
  core_services: "Our Core Services",
  partners: "Our Technology Partners",
  management: "Meet Our Management",
  why_choose: "Why Choose En-Tech S.C",
  core_values: "Our Core Values",
  services: "Services & Dedicated Pages",
  projects: "Successfully Delivered Projects",
  vacancy: "Vacancy Management",
  news: "News & Announcements",
  orders: "Orders & Contact Inbox",
  subscribers: "Newsletter Subscribers",
  roles: "Roles & Access Matrix",
  users: "User Accounts & OTP",
  audit_logs: "Audit Log",
  trash: "Trash / Archive",
  settings: "Settings",
};

function AdminModal({
  isOpen,
  title,
  subtitle,
  onClose,
  maxWidth = "max-w-xl",
  children,
}: {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div
        className={`relative w-full ${maxWidth} portal-card rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-900`}
      >
        <div className="flex items-center justify-between px-6 py-4 portal-action-btn shrink-0">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight">{title}</h3>
            {subtitle && <p className="text-[11px] text-white/80 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function PortalNavButton({
  tab,
  label,
  icon: Icon,
  badge,
  indented = false,
  activeTab,
  onNavigate,
}: {
  tab: AdminTab;
  label: string;
  icon: any;
  badge?: number | string;
  indented?: boolean;
  activeTab: AdminTab;
  onNavigate: (tab: AdminTab) => void;
}) {
  const active = activeTab === tab;
  return (
    <button
      type="button"
      onClick={() => onNavigate(tab)}
      className={`w-full flex items-center justify-between gap-2.5 ${
        indented ? "pl-8 pr-3" : "px-3"
      } py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer text-left whitespace-nowrap ${
        active
          ? "bg-[#0C4D69]/10 text-[#0C4D69] font-bold"
          : "hover:bg-slate-100/80 dark:hover:bg-slate-800/70 opacity-85 hover:opacity-100"
      }`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
      {badge !== undefined && Number(badge) > 0 && (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
            active ? "bg-[#0C4D69] text-white" : "bg-slate-200/80 text-slate-700"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

export default function AdminDashboardView({
  setView,
  darkMode,
  setDarkMode,
}: {
  setView: (v: string) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}) {
  const { user, authFetch, hasPermission, hasAnyModulePermission, logout } = useAuth();
  const {
    heroSlides,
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
    refreshContent,
  } = useSiteData();

  const canAccessTrash = ALL_MODULES.some((m) => hasPermission(m, "delete") || hasPermission(m, "view"));
  const canSeeContentGroup = CONTENT_TABS.some((t) => hasAnyModulePermission(t.module));
  const canManageUsersRoles = hasAnyModulePermission("users_roles");
  const canManageTheme = hasAnyModulePermission("theme");

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [contentGroupOpen, setContentGroupOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>(
    canManageTheme ? "theme" : "password"
  );

  // Ctrl+K Quick Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const [toast, setToast] = useState<{ id: number; type: "ok" | "err"; text: string } | null>(null);
  const [activeModal, setActiveModal] = useState<ModalKey>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Admin-specific datasets
  const [adminNews, setAdminNews] = useState<NewsPost[]>(news);
  const [adminUsers, setAdminUsers] = useState<AuthUser[]>([]);
  const [adminRoles, setAdminRoles] = useState<RoleItem[]>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: string; email: string; subscribedAt: string }>>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditResultFilter, setAuditResultFilter] = useState<"all" | "success" | "failed">("all");
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<"all" | "info" | "warning" | "critical">("all");
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogItem | null>(null);
  const [trashItems, setTrashItems] = useState<TrashSummaryItem[]>([]);
  const [vacancyApps, setVacancyApps] = useState<VacancyApplicationItem[]>([]);
  const [vacancySubTab, setVacancySubTab] = useState<"listings" | "applications">("listings");
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [showSqlDeleteGuide, setShowSqlDeleteGuide] = useState(false);
  const [resetPwTarget, setResetPwTarget] = useState<AuthUser | null>(null);
  const [resetPwBusy, setResetPwBusy] = useState(false);
  const [resetPwForm, setResetPwForm] = useState<{
    resetMode: "auto" | "manual";
    manualPassword: string;
    confirmPassword: string;
    mustChangePassword: boolean;
    sendNotifications: boolean;
  }>({
    resetMode: "auto",
    manualPassword: "",
    confirmPassword: "",
    mustChangePassword: true,
    sendNotifications: true,
  });
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [smtpDiagnostics, setSmtpDiagnostics] = useState<SmtpDiagnostics | null>(null);
  const [testEmailTo, setTestEmailTo] = useState(user?.email || "");
  const [testEmailBusy, setTestEmailBusy] = useState(false);
  const [tempCredNotice, setTempCredNotice] = useState<{
    username: string;
    email: string;
    tempPassword: string;
    loginUrl?: string;
    emailSent?: boolean;
    smsSent?: boolean;
    emailError?: string;
    context: string;
  } | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 5500);
  }, []);

  const loadProtectedData = useCallback(async () => {
    try {
      const bootRes = await authFetch("/api/admin/bootstrap");
      if (bootRes.ok) {
        const boot = await bootRes.json();
        if (Array.isArray(boot.news)) setAdminNews(boot.news);
      }

      if (hasPermission("users_roles", "view")) {
        const [uRes, rRes, aRes] = await Promise.all([
          authFetch("/api/admin/users"),
          authFetch("/api/admin/roles"),
          authFetch("/api/admin/audit-logs"),
        ]);
        if (uRes.ok) setAdminUsers((await uRes.json()).users || []);
        if (rRes.ok) setAdminRoles((await rRes.json()).roles || []);
        if (aRes.ok) {
          const aData = await aRes.json();
          setAuditLogs(aData.logs || []);
          setSmtpConfigured(Boolean(aData.smtpConfigured));
          if (aData.smtpDiagnostics) {
            setSmtpDiagnostics(aData.smtpDiagnostics);
          }
        }
      }

      if (hasPermission("subscribers", "view")) {
        const sRes = await authFetch("/api/admin/subscribers");
        if (sRes.ok) setSubscribers((await sRes.json()).subscribers || []);
      }

      if (hasPermission("orders", "view")) {
        const oRes = await authFetch("/api/admin/orders");
        if (oRes.ok) {
          const oData = await oRes.json();
          setOrders(oData.orders || []);
          setContacts(oData.contacts || []);
        }
      }

      if (hasPermission("vacancy", "view")) {
        const vaRes = await authFetch("/api/admin/vacancy-applications");
        if (vaRes.ok) {
          setVacancyApps((await vaRes.json()).applications || []);
        }
      }

      const tRes = await authFetch("/api/admin/trash");
      if (tRes.ok) {
        setTrashItems((await tRes.json()).items || []);
      }
    } catch (err) {
      console.error("Failed loading protected data:", err);
    }
  }, [authFetch, hasPermission]);

  useEffect(() => {
    if (user) {
      loadProtectedData();
    }
  }, [user, loadProtectedData]);

  // --- Form states for modals ---
  const [heroForm, setHeroForm] = useState<Partial<HeroSlide>>({
    badge: "",
    title: "",
    subtitle: "",
    actionText: "Discover Services",
    secondaryActionText: "Contact Us",
    actionRoute: "service-web",
    imageUrl: "/assets/image/hero_slide1.jpg",
    sortOrder: 5,
  });
  const [editingHeroId, setEditingHeroId] = useState<number | null>(null);

  const [csForm, setCsForm] = useState<Partial<CoreServiceCard>>({
    badge: "",
    title: "",
    description: "",
    imageUrl: "/assets/image/services_web.jpg",
    route: "service-web",
    orderServiceId: "web-dev",
    orderServiceTitle: "Web Design & Development",
    sortOrder: 5,
  });
  const [editingCsId, setEditingCsId] = useState<string | null>(null);

  const [partnerForm, setPartnerForm] = useState<Partial<PartnerItem>>({ name: "", slug: "", website: "" });
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);

  const [mgmtForm, setMgmtForm] = useState<Partial<TeamMember>>({
    name: "",
    role: "",
    bio: "",
    imageUrl: "/assets/image/sosina.png",
    sortOrder: 5,
  });
  const [editingMgmtId, setEditingMgmtId] = useState<string | null>(null);

  const [wcForm, setWcForm] = useState<Partial<BenefitItem>>({
    title: "",
    description: "",
    iconName: "Lightbulb",
    sortOrder: 4,
  });
  const [editingWcId, setEditingWcId] = useState<string | null>(null);

  const [cvForm, setCvForm] = useState<Partial<CoreValueItem>>({
    title: "",
    amharicTitle: "",
    description: "",
    iconName: "Star",
    sortOrder: 6,
  });
  const [editingCvId, setEditingCvId] = useState<string | null>(null);

  const [srvForm, setSrvForm] = useState<{
    title: string;
    shortDesc: string;
    description: string;
    category: "web-dev" | "website-dev" | "graphics" | "erp-system";
    subCategory: string;
    priceEst: string;
    featuresText: string;
  }>({
    title: "",
    shortDesc: "",
    description: "",
    category: "web-dev",
    subCategory: "",
    priceEst: "$1,500 - $4,000",
    featuresText: "",
  });
  const [editingSrvId, setEditingSrvId] = useState<string | null>(null);
  const [detailCat, setDetailCat] = useState<"web-dev" | "website-dev" | "graphics" | "erp-system">("web-dev");
  const [detailEdit, setDetailEdit] = useState({ title: "", bannerImage: "", introText: "" });

  const [vacForm, setVacForm] = useState<Partial<VacancyItem>>({
    title: "",
    vacancyNumber: "",
    vacancyType: "new",
    status: "Open",
    applyIn: "Online",
    applyInstructions: "",
    placeOfWork: "Head Office, Addis Ababa",
    positions: "1 position",
    salary: "As Per The Company's Salary Scale & Attractive",
    education: "",
    experience: "",
    startDate: "",
    endDate: "",
    rolesAndResp: "",
    jobPurpose: "",
  });
  const [editingVacId, setEditingVacId] = useState<string | null>(null);

  // Delivered Projects filters & modal form
  const availableProjectCategories =
    theme.projectCategories && theme.projectCategories.length > 0
      ? theme.projectCategories
      : [...PROJECT_CATEGORIES];
  const [projectCatFilter, setProjectCatFilter] = useState<string>("All");
  const [projectSubCatFilter, setProjectSubCatFilter] = useState<string>("All");
  const [projectSearch, setProjectSearch] = useState<string>("");
  const [projectForm, setProjectForm] = useState<{
    projectTitle: string;
    companyName: string;
    companyLogo: string;
    imageUrl: string;
    category: string;
    subCategory: string;
    customSubCategory: string;
    deployLink: string;
    deliveryDate: string;
    description: string;
    clientSector: string;
    technologiesText: string;
    featured: boolean;
  }>({
    projectTitle: "",
    companyName: "",
    companyLogo: "/assets/image/logo_light.png",
    imageUrl: "/assets/image/web_project1.jpg",
    category: "Enterprise System",
    subCategory: "Logo Design",
    customSubCategory: "",
    deployLink: "",
    deliveryDate: new Date().toISOString().slice(0, 10),
    description: "",
    clientSector: "",
    technologiesText: "",
    featured: true,
  });
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Theme & Enterprise Config
  const [themeForm, setThemeForm] = useState<ThemeSettings>(theme);
  useEffect(() => {
    setThemeForm(theme);
  }, [theme]);

  const [newsForm, setNewsForm] = useState({
    title: "",
    category: "Announcement",
    summary: "",
    content: "",
    imageUrl: "/assets/image/web_banner.jpg",
    published: true,
  });
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);

  const [userForm, setUserForm] = useState<{
    fullName: string;
    username: string;
    email: string;
    phone: string;
    roleId: string;
    otpEnabled: boolean;
    passwordMode: "auto" | "manual";
    manualPassword: string;
    mustChangePassword: boolean;
  }>({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    roleId: "role_content_manager",
    otpEnabled: true,
    passwordMode: "auto",
    manualPassword: "",
    mustChangePassword: true,
  });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [roleForm, setRoleForm] = useState<{
    name: string;
    description: string;
    permissions: string[];
  }>({
    name: "",
    description: "",
    permissions: ["news:view", "news:create"],
  });
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  const filteredAuditLogs = auditLogs.filter((entry) => {
    if (auditResultFilter !== "all" && entry.result !== auditResultFilter) return false;
    if (auditSeverityFilter !== "all" && entry.metadata?.severity !== auditSeverityFilter) return false;
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      entry.eventType,
      entry.action,
      entry.actor?.username,
      entry.actor?.fullName,
      entry.target?.resourceType,
      entry.target?.label,
      entry.source?.ip,
      entry.source?.device,
      entry.metadata?.eventId,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const filteredAdminProjects = deliveredProjects.filter((p) => {
    if (projectCatFilter !== "All" && p.category !== projectCatFilter) return false;
    if (
      projectCatFilter === "Graphics Design" &&
      projectSubCatFilter !== "All" &&
      (p.subCategory || "") !== projectSubCatFilter
    ) {
      return false;
    }
    const q = projectSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      p.projectTitle,
      p.companyName,
      p.category,
      p.subCategory,
      p.clientSector,
      p.description,
      ...(p.technologies || []),
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  // Pagination hooks (default 5, options 5, 10, 50, 100, All)
  const heroPag = useRecordPagination(heroSlides, 5);
  const coreServicesPag = useRecordPagination(coreServices, 5);
  const partnersPag = useRecordPagination(partners, 5);
  const managementPag = useRecordPagination(management, 5);
  const whyChoosePag = useRecordPagination(whyChoose, 5);
  const coreValuesPag = useRecordPagination(coreValues, 5);
  const servicesPag = useRecordPagination(services, 5);
  const projectsPag = useRecordPagination(filteredAdminProjects, 5);
  const vacanciesPag = useRecordPagination(vacancies, 5);
  const vacancyAppsPag = useRecordPagination(vacancyApps, 5);
  const newsPag = useRecordPagination(adminNews, 5);
  const subscribersPag = useRecordPagination(subscribers, 5);
  const ordersPag = useRecordPagination(orders, 5);
  const contactsPag = useRecordPagination(contacts, 5);
  const rolesPag = useRecordPagination(adminRoles, 5);
  const usersPag = useRecordPagination(adminUsers, 5);
  const auditPag = useRecordPagination(filteredAuditLogs, 5);
  const trashPag = useRecordPagination(trashItems, 5);

  if (!user) {
    return null;
  }

  const handleThemeModeToggle = (nextDark: boolean) => {
    setDarkMode(nextDark);
    localStorage.setItem("theme-selection", nextDark ? "dark" : "light");
    if (nextDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    setThemeForm((prev) => ({ ...prev, defaultMode: nextDark ? "dark" : "light" }));
  };

  const apiMutate = async (url: string, method: string, body?: unknown, successMsg = "Saved successfully!") => {
    try {
      const res = await authFetch(url, {
        method,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Operation failed.");
        return null;
      }
      showToast("ok", data.message || successMsg);
      await Promise.all([refreshContent(), loadProtectedData()]);
      return data;
    } catch {
      showToast("err", "Network error while saving.");
      return null;
    }
  };

  const askConfirm = (config: ConfirmState) => {
    setConfirmState(config);
  };

  const handleConfirmExecute = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  const navigateTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    setSearchFocused(false);
  };

  // Quick Search Results
  const quickSearchItems = (() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ label: string; category: string; tab: AdminTab }> = [];

    const tryPush = (label: string, category: string, tab: AdminTab, allowed: boolean) => {
      if (!allowed) return;
      if (label.toLowerCase().includes(q) || category.toLowerCase().includes(q)) {
        results.push({ label, category, tab });
      }
    };

    tryPush("Executive Dashboard", "Overview", "dashboard", true);
    CONTENT_TABS.forEach((t) => tryPush(t.label, "Website Content", t.key, hasAnyModulePermission(t.module)));
    tryPush("Vacancy Management", "Careers", "vacancy", hasAnyModulePermission("vacancy"));
    tryPush("News & Announcements", "Editorial", "news", hasAnyModulePermission("news"));
    tryPush("Orders & Contact Inbox", "Sales & Support", "orders", hasAnyModulePermission("orders"));
    tryPush("Newsletter Subscribers", "Marketing", "subscribers", hasAnyModulePermission("subscribers"));
    tryPush("Roles & Access Matrix", "Security", "roles", canManageUsersRoles);
    tryPush("Users & OTP Controls", "Security", "users", canManageUsersRoles);
    tryPush("Audit Log", "Security & Compliance", "audit_logs", hasPermission("users_roles", "view"));
    tryPush("Trash / Archive", "Restore", "trash", canAccessTrash);
    tryPush("System Settings & Theme Studio", "Settings", "settings", true);

    if (hasPermission("hero_section", "view")) {
      heroSlides.forEach((h) => tryPush(h.title, "Hero Slide", "hero_section", true));
    }
    if (hasPermission("core_services", "view")) {
      coreServices.forEach((c) => tryPush(c.title, "Core Service", "core_services", true));
    }
    if (hasPermission("services", "view")) {
      services.forEach((s) => tryPush(s.title, "Service Package", "services", true));
    }
    if (hasPermission("projects", "view")) {
      deliveredProjects.forEach((p) =>
        tryPush(`${p.projectTitle} — ${p.companyName}`, "Delivered Project", "projects", true)
      );
    }
    if (hasPermission("vacancy", "view")) {
      vacancies.forEach((v) => tryPush(`${v.title} (${v.vacancyNumber})`, "Vacancy", "vacancy", true));
    }
    if (hasPermission("news", "view")) {
      adminNews.forEach((n) => tryPush(n.title, "News Post", "news", true));
    }
    if (hasPermission("orders", "view")) {
      orders.forEach((o) => tryPush(`${o.serviceTitle} — ${o.fullName}`, "Client Order", "orders", true));
    }
    if (hasPermission("users_roles", "view")) {
      adminUsers.forEach((u) => tryPush(`${u.fullName} (@${u.username})`, "User Account", "users", true));
    }

    return results.slice(0, 8);
  })();

  // --- Modal Openers ---
  const openHeroModal = (item?: HeroSlide) => {
    if (item) {
      setEditingHeroId(item.id);
      setHeroForm({
        ...item,
        imageUrl: item.imageUrl || "/assets/image/hero_slide1.jpg",
        actionRoute: item.actionRoute || "service-web",
      });
    } else {
      setEditingHeroId(null);
      setHeroForm({
        badge: "",
        title: "",
        subtitle: "",
        actionText: "Discover Services",
        secondaryActionText: "Contact Us",
        actionRoute: "service-web",
        imageUrl: "/assets/image/hero_slide1.jpg",
        sortOrder: heroSlides.length + 1,
      });
    }
    setActiveModal("hero_slide");
  };

  const openCoreServiceModal = (item?: CoreServiceCard) => {
    if (item) {
      setEditingCsId(item.id);
      setCsForm(item);
    } else {
      setEditingCsId(null);
      setCsForm({
        badge: "",
        title: "",
        description: "",
        imageUrl: "/assets/image/services_web.jpg",
        route: "service-web",
        orderServiceId: "web-dev",
        orderServiceTitle: "Web Design & Development",
        sortOrder: coreServices.length + 1,
      });
    }
    setActiveModal("core_service");
  };

  const openPartnerModal = (item?: PartnerItem) => {
    if (item) {
      setEditingPartnerId(item.id || item.slug);
      setPartnerForm(item);
    } else {
      setEditingPartnerId(null);
      setPartnerForm({ name: "", slug: "", website: "" });
    }
    setActiveModal("partner");
  };

  const openManagementModal = (item?: TeamMember) => {
    if (item) {
      setEditingMgmtId(String(item.id));
      setMgmtForm(item);
    } else {
      setEditingMgmtId(null);
      setMgmtForm({
        name: "",
        role: "",
        bio: "",
        imageUrl: "/assets/image/sosina.png",
        sortOrder: management.length + 1,
      });
    }
    setActiveModal("management");
  };

  const openWhyChooseModal = (item?: BenefitItem) => {
    if (item) {
      setEditingWcId(String(item.id));
      setWcForm(item);
    } else {
      setEditingWcId(null);
      setWcForm({ title: "", description: "", iconName: "Lightbulb", sortOrder: whyChoose.length + 1 });
    }
    setActiveModal("why_choose");
  };

  const openCoreValueModal = (item?: CoreValueItem) => {
    if (item) {
      setEditingCvId(item.id);
      setCvForm(item);
    } else {
      setEditingCvId(null);
      setCvForm({ title: "", amharicTitle: "", description: "", iconName: "Star", sortOrder: coreValues.length + 1 });
    }
    setActiveModal("core_value");
  };

  const openServiceModal = (item?: any) => {
    if (item) {
      setEditingSrvId(item.id);
      setSrvForm({
        title: item.title,
        shortDesc: item.shortDesc || "",
        description: item.description || "",
        category: item.category || "web-dev",
        subCategory: item.subCategory || "",
        priceEst: item.priceEst || "",
        featuresText: (item.features || []).join("\n"),
      });
    } else {
      setEditingSrvId(null);
      setSrvForm({
        title: "",
        shortDesc: "",
        description: "",
        category: "web-dev",
        subCategory: "",
        priceEst: "$1,500 - $4,000",
        featuresText: "",
      });
    }
    setActiveModal("service");
  };

  const openServiceDetailModal = (cat: "web-dev" | "website-dev" | "graphics" | "erp-system") => {
    setDetailCat(cat);
    const d = detailedServices[cat];
    if (d) {
      setDetailEdit({ title: d.title, bannerImage: d.bannerImage, introText: d.introText });
    }
    setActiveModal("service_detail");
  };

  const openProjectModal = (item?: DeliveredProjectItem) => {
    if (item) {
      setEditingProjectId(item.id);
      const isPresetSub = GRAPHICS_PROJECT_SUBCATEGORIES.includes(
        (item.subCategory || "") as (typeof GRAPHICS_PROJECT_SUBCATEGORIES)[number]
      );
      setProjectForm({
        projectTitle: item.projectTitle,
        companyName: item.companyName,
        companyLogo: item.companyLogo || "/assets/image/logo_light.png",
        imageUrl: item.imageUrl || "/assets/image/web_project1.jpg",
        category: item.category,
        subCategory:
          item.category === "Graphics Design"
            ? isPresetSub
              ? item.subCategory || "Logo Design"
              : item.subCategory
              ? "Other"
              : "Logo Design"
            : "Logo Design",
        customSubCategory:
          item.category === "Graphics Design" && item.subCategory && !isPresetSub ? item.subCategory : "",
        deployLink: item.deployLink || "",
        deliveryDate: toDateInputValue(item.deliveryDate) || new Date().toISOString().slice(0, 10),
        description: item.description || "",
        clientSector: item.clientSector || "",
        technologiesText: (item.technologies || []).join(", "),
        featured: Boolean(item.featured),
      });
    } else {
      setEditingProjectId(null);
      setProjectForm({
        projectTitle: "",
        companyName: "",
        companyLogo: "/assets/image/logo_light.png",
        imageUrl: "/assets/image/web_project1.jpg",
        category: projectCatFilter !== "All" ? projectCatFilter : availableProjectCategories[0] || "Enterprise System",
        subCategory:
          projectSubCatFilter !== "All" &&
          GRAPHICS_PROJECT_SUBCATEGORIES.includes(projectSubCatFilter as (typeof GRAPHICS_PROJECT_SUBCATEGORIES)[number])
            ? projectSubCatFilter
            : "Logo Design",
        customSubCategory: "",
        deployLink: "",
        deliveryDate: new Date().toISOString().slice(0, 10),
        description: "",
        clientSector: "",
        technologiesText: "",
        featured: true,
      });
    }
    setActiveModal("project");
  };

  const openVacancyModal = (item?: VacancyItem) => {
    if (item) {
      setEditingVacId(item.id);
      setVacForm({
        ...item,
        applyIn: item.applyIn || "Online",
        applyInstructions: item.applyInstructions || "",
        startDate: toDateInputValue(item.startDate),
        endDate: toDateInputValue(item.endDate),
      });
    } else {
      setEditingVacId(null);
      const today = new Date().toISOString().slice(0, 10);
      setVacForm({
        title: "",
        vacancyNumber: "",
        vacancyType: "new",
        status: "Open",
        applyIn: "Online",
        applyInstructions: "",
        placeOfWork: "Head Office, Addis Ababa",
        positions: "1 position",
        salary: "As Per The Company's Salary Scale & Attractive",
        education: "",
        experience: "",
        startDate: today,
        endDate: "",
        rolesAndResp: "",
        jobPurpose: "",
      });
    }
    setActiveModal("vacancy");
  };

  const openNewsModal = (item?: NewsPost) => {
    if (item) {
      setEditingNewsId(item.id);
      setNewsForm({
        title: item.title,
        category: item.category,
        summary: item.summary,
        content: item.content,
        imageUrl: item.imageUrl,
        published: item.published,
      });
    } else {
      setEditingNewsId(null);
      setNewsForm({
        title: "",
        category: "Announcement",
        summary: "",
        content: "",
        imageUrl: "/assets/image/web_banner.jpg",
        published: true,
      });
    }
    setActiveModal("news");
  };

  const openUserModal = (u?: AuthUser) => {
    if (u) {
      setEditingUserId(u.id);
      setUserForm({
        fullName: u.fullName,
        username: u.username,
        email: u.email,
        phone: u.phone,
        roleId: u.roleId,
        otpEnabled: u.otpEnabled,
        passwordMode: "auto",
        manualPassword: "",
        mustChangePassword: Boolean(u.mustChangePassword),
      });
    } else {
      setEditingUserId(null);
      setUserForm({
        fullName: "",
        username: "",
        email: "",
        phone: "",
        roleId: adminRoles[1]?.id || adminRoles[0]?.id || "role_content_manager",
        otpEnabled: true,
        passwordMode: "auto",
        manualPassword: "",
        mustChangePassword: true,
      });
    }
    setActiveModal("user");
  };

  const openRoleModal = (r?: RoleItem) => {
    if (r) {
      setEditingRoleId(r.id);
      setRoleForm({
        name: r.name,
        description: r.description,
        permissions: normalizePermissionsForUI(r.permissions),
      });
    } else {
      setEditingRoleId(null);
      setRoleForm({
        name: "",
        description: "",
        permissions: ["news:view"],
      });
    }
    setActiveModal("role");
  };

  // --- Save Handlers ---
  const saveHeroSlide = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingHeroId !== null ? `/api/admin/hero-slides/${editingHeroId}` : "/api/admin/hero-slides";
    const ok = await apiMutate(url, editingHeroId !== null ? "PUT" : "POST", heroForm);
    if (ok) {
      setActiveModal(null);
      setEditingHeroId(null);
    }
  };

  const saveCoreService = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingCsId ? `/api/admin/core-services/${editingCsId}` : "/api/admin/core-services";
    const ok = await apiMutate(url, editingCsId ? "PUT" : "POST", csForm);
    if (ok) {
      setActiveModal(null);
      setEditingCsId(null);
    }
  };

  const savePartner = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingPartnerId ? `/api/admin/partners/${editingPartnerId}` : "/api/admin/partners";
    const ok = await apiMutate(url, editingPartnerId ? "PUT" : "POST", partnerForm);
    if (ok) {
      setActiveModal(null);
      setEditingPartnerId(null);
    }
  };

  const saveManagementMember = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingMgmtId ? `/api/admin/management/${editingMgmtId}` : "/api/admin/management";
    const ok = await apiMutate(url, editingMgmtId ? "PUT" : "POST", mgmtForm);
    if (ok) {
      setActiveModal(null);
      setEditingMgmtId(null);
    }
  };

  const saveWhyChoose = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingWcId ? `/api/admin/why-choose/${editingWcId}` : "/api/admin/why-choose";
    const ok = await apiMutate(url, editingWcId ? "PUT" : "POST", wcForm);
    if (ok) {
      setActiveModal(null);
      setEditingWcId(null);
    }
  };

  const saveCoreValue = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingCvId ? `/api/admin/core-values/${editingCvId}` : "/api/admin/core-values";
    const ok = await apiMutate(url, editingCvId ? "PUT" : "POST", cvForm);
    if (ok) {
      setActiveModal(null);
      setEditingCvId(null);
    }
  };

  const saveServiceItem = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      ...srvForm,
      features: srvForm.featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const url = editingSrvId ? `/api/admin/services/${editingSrvId}` : "/api/admin/services";
    const ok = await apiMutate(url, editingSrvId ? "PUT" : "POST", payload);
    if (ok) {
      setActiveModal(null);
      setEditingSrvId(null);
    }
  };

  const saveServiceDetail = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await apiMutate(`/api/admin/service-details/${detailCat}`, "PUT", detailEdit, "Service page updated!");
    if (ok) {
      setActiveModal(null);
    }
  };

  const saveDeliveredProject = async (e: FormEvent) => {
    e.preventDefault();
    const resolvedSub =
      projectForm.category === "Graphics Design"
        ? projectForm.subCategory === "Other"
          ? projectForm.customSubCategory.trim()
          : projectForm.subCategory
        : "";
    if (projectForm.category === "Graphics Design" && !resolvedSub) {
      showToast("err", "Please select or enter a Graphics Design sub-category.");
      return;
    }
    const payload = {
      projectTitle: projectForm.projectTitle.trim(),
      companyName: projectForm.companyName.trim(),
      companyLogo: projectForm.companyLogo.trim(),
      imageUrl: projectForm.imageUrl.trim(),
      category: projectForm.category,
      subCategory: resolvedSub,
      deployLink: projectForm.deployLink.trim(),
      deliveryDate: projectForm.deliveryDate,
      description: projectForm.description.trim(),
      clientSector: projectForm.clientSector.trim(),
      technologies: projectForm.technologiesText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      featured: projectForm.featured,
    };
    const url = editingProjectId ? `/api/admin/projects/${editingProjectId}` : "/api/admin/projects";
    const ok = await apiMutate(url, editingProjectId ? "PUT" : "POST", payload);
    if (ok) {
      setActiveModal(null);
      setEditingProjectId(null);
    }
  };

  const saveVacancy = async (e: FormEvent) => {
    e.preventDefault();
    if (!vacForm.startDate || !vacForm.endDate) {
      showToast("err", "Please select both Start Date and End Date.");
      return;
    }
    const url = editingVacId ? `/api/admin/vacancies/${editingVacId}` : "/api/admin/vacancies";
    const ok = await apiMutate(url, editingVacId ? "PUT" : "POST", vacForm);
    if (ok) {
      setActiveModal(null);
      setEditingVacId(null);
    }
  };

  const saveNewsPost = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingNewsId ? `/api/admin/news/${editingNewsId}` : "/api/admin/news";
    const ok = await apiMutate(url, editingNewsId ? "PUT" : "POST", newsForm);
    if (ok) {
      setActiveModal(null);
      setEditingNewsId(null);
    }
  };

  const saveThemeSettings = async (overridePayload?: ThemeSettings) => {
    const payload = overridePayload || themeForm;
    const ok = await apiMutate("/api/admin/theme", "PUT", payload, "Settings & theme saved to database.");
    if (ok) {
      const isDark = payload.defaultMode === "dark";
      setDarkMode(isDark);
      localStorage.setItem("theme-selection", payload.defaultMode);
    }
  };

  const handleResetThemeDefaults = () => {
    setThemeForm((prev) => ({
      ...prev,
      defaultMode: "light",
      primaryColor: "#0C4D69",
      actionButtonColor: "#0C4D69",
      accentColor: "#22D3EE",
      sidebarBgColor: "",
      sidebarTextColor: "",
      pageTitleColor: "",
      cardBorderColor: "",
      darkBorderColor: "#FAEA07",
      cardDisplayMethod: "1px",
      cardBgColor: "",
      tableBorderColor: "",
      tableHeaderColor: "",
      workspaceBgColor: "",
      workspaceTextColor: "",
    }));
    showToast("ok", "Theme defaults restored (#0C4D69 brand, #FAEA07 dark border). Click Save Theme to persist.");
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUserId && userForm.passwordMode === "manual") {
      if (!evaluatePasswordRules(userForm.manualPassword).valid) {
        showToast("err", "Manual password must meet all 5 strength rules (8+ chars, upper, lower, number, special).");
        return;
      }
    }
    const url = editingUserId ? `/api/admin/users/${editingUserId}` : "/api/admin/users";
    const method = editingUserId ? "PUT" : "POST";
    const res = await apiMutate(url, method, userForm);
    if (res) {
      setActiveModal(null);
      setEditingUserId(null);
      if (res.tempPasswordFallback && res.user) {
        setTempCredNotice({
          username: res.user.username,
          email: res.user.email,
          tempPassword: res.tempPasswordFallback,
          loginUrl: res.loginUrl,
          emailSent: res.notifications?.email === "sent",
          smsSent: res.notifications?.sms === "sent",
          emailError:
            res.emailError ||
            (!res.smtpConfigured ? "SMTP_PASS (Gmail App Password) is not configured in Secrets." : undefined),
          context:
            userForm.passwordMode === "manual"
              ? "New Staff Account Created (Manual Password)"
              : "New Staff Account Created (7-Char Temp Password)",
        });
      }
    }
  };

  const openResetPwModal = (u: AuthUser) => {
    setResetPwTarget(u);
    setResetPwForm({
      resetMode: "auto",
      manualPassword: "",
      confirmPassword: "",
      mustChangePassword: true,
      sendNotifications: true,
    });
  };

  const handleSubmitResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetPwTarget) return;
    if (resetPwForm.resetMode === "manual") {
      if (!evaluatePasswordRules(resetPwForm.manualPassword).valid) {
        showToast("err", "Manual password must meet all 5 strength rules.");
        return;
      }
      if (resetPwForm.manualPassword !== resetPwForm.confirmPassword) {
        showToast("err", "Manual passwords do not match.");
        return;
      }
    }
    setResetPwBusy(true);
    try {
      const targetUser = resetPwTarget;
      const res = await apiMutate(`/api/admin/users/${targetUser.id}/reset-password`, "POST", {
        resetMode: resetPwForm.resetMode,
        manualPassword: resetPwForm.resetMode === "manual" ? resetPwForm.manualPassword : undefined,
        mustChangePassword: resetPwForm.mustChangePassword,
        sendNotifications: resetPwForm.sendNotifications,
      });
      if (res) {
        setResetPwTarget(null);
        if (res.tempPasswordFallback) {
          setTempCredNotice({
            username: targetUser.username,
            email: targetUser.email,
            tempPassword: res.tempPasswordFallback,
            loginUrl: res.loginUrl,
            emailSent: res.notifications?.email === "sent",
            smsSent: res.notifications?.sms === "sent",
            emailError:
              res.emailError ||
              (!res.smtpConfigured && resetPwForm.sendNotifications
                ? "SMTP_PASS (Gmail App Password) is not configured in Secrets."
                : undefined),
            context:
              resetPwForm.resetMode === "manual"
                ? "Manual Password Reset Applied"
                : "Password Reset (7-Char Mixed Temp Password)",
          });
        }
      }
    } finally {
      setResetPwBusy(false);
    }
  };

  const handleDownloadCv = async (app: VacancyApplicationItem) => {
    try {
      const res = await authFetch(`/api/admin/cv/${encodeURIComponent(app.id)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast("err", err.error || "Failed to download CV.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = app.cvFilename || `cv_${app.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast("err", "Network error while downloading CV.");
    }
  };

  const handleAddProjectCategory = () => {
    const clean = newCategoryInput.trim();
    if (!clean) return;
    const current =
      themeForm.projectCategories && themeForm.projectCategories.length > 0
        ? themeForm.projectCategories
        : [...PROJECT_CATEGORIES];
    if (current.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      showToast("err", "Category already exists.");
      return;
    }
    setThemeForm({ ...themeForm, projectCategories: [...current, clean] });
    setNewCategoryInput("");
  };

  const handleRemoveProjectCategory = (cat: string) => {
    const current =
      themeForm.projectCategories && themeForm.projectCategories.length > 0
        ? themeForm.projectCategories
        : [...PROJECT_CATEGORIES];
    if (current.length <= 1) {
      showToast("err", "At least one project category is required.");
      return;
    }
    setThemeForm({
      ...themeForm,
      projectCategories: current.filter((c) => c !== cat),
    });
  };

  const handleResetDefaultCategories = () => {
    setThemeForm({
      ...themeForm,
      projectCategories: [...PROJECT_CATEGORIES],
    });
    showToast("ok", "Restored the 3 default categories. Click Save to apply.");
  };

  const handleSendTestEmail = async (e: FormEvent) => {
    e.preventDefault();
    setTestEmailBusy(true);
    try {
      const res = await authFetch("/api/admin/test-email", {
        method: "POST",
        body: JSON.stringify({ toEmail: testEmailTo || user.email }),
      });
      const data = await res.json();
      if (data.diagnostics) {
        setSmtpDiagnostics(data.diagnostics);
        setSmtpConfigured(Boolean(data.diagnostics.configured));
      }
      if (!res.ok) {
        showToast("err", data.error || "SMTP test delivery failed.");
      } else {
        showToast("ok", data.message || "Test email sent successfully!");
      }
      await loadProtectedData();
    } catch {
      showToast("err", "Network error testing SMTP email.");
    } finally {
      setTestEmailBusy(false);
    }
  };

  const handleSaveRole = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingRoleId ? `/api/admin/roles/${editingRoleId}` : "/api/admin/roles";
    const res = await apiMutate(url, editingRoleId ? "PUT" : "POST", roleForm);
    if (res) {
      setActiveModal(null);
      setEditingRoleId(null);
    }
  };

  const handleUpdateMyPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!evaluatePasswordRules(pwForm.newPassword).valid) {
      showToast("err", "Please meet all 5 password strength rules.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast("err", "Passwords do not match.");
      return;
    }
    const ok = await apiMutate("/api/auth/change-password", "POST", {
      currentPassword: pwForm.currentPassword,
      newPassword: pwForm.newPassword,
    });
    if (ok) {
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    }
  };

  const toggleRolePermission = (mod: PermissionModule, act: PermissionAction) => {
    const key = `${mod}:${act}`;
    const has = roleForm.permissions.includes(key);
    const next = has ? roleForm.permissions.filter((p) => p !== key) : [...roleForm.permissions, key];
    setRoleForm({ ...roleForm, permissions: next });
  };

  const toggleModuleAllActions = (mod: PermissionModule) => {
    const modKeys = ALL_ACTIONS.map((a) => `${mod}:${a}`);
    const allChecked = modKeys.every((k) => roleForm.permissions.includes(k));
    const withoutMod = roleForm.permissions.filter((p) => !p.startsWith(`${mod}:`));
    setRoleForm({
      ...roleForm,
      permissions: allChecked ? withoutMod : [...withoutMod, ...modKeys],
    });
  };

  const pendingOrderCount = orders.filter((o) => o.status === "pending").length;

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="px-4 h-16 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigateTab("dashboard")}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl portal-action-btn flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            <img
              src={resolveAssetUrl("/assets/image/logo_light.png")}
              alt={theme.companyName}
              className="w-6 h-6 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold portal-page-title truncate leading-tight">
              {theme.companyName || "EN-TECH S.C"}
            </div>
            <div className="text-[11px] text-slate-500 truncate leading-tight">
              {theme.tagline || "Enterprise Portal"}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          aria-label="Close navigation drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <PortalNavButton tab="dashboard" label="Dashboard" icon={LayoutDashboard} activeTab={activeTab} onNavigate={navigateTab} />

        {canSeeContentGroup && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setContentGroupOpen(!contentGroupOpen)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-semibold hover:bg-slate-100/80 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 shrink-0" />
                <span>Website Content</span>
              </span>
              {contentGroupOpen ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {contentGroupOpen && (
              <div className="mt-1 space-y-0.5">
                {CONTENT_TABS.filter((t) => hasAnyModulePermission(t.module)).map((item) => (
                  <React.Fragment key={item.key}>
                    <PortalNavButton
                      tab={item.key}
                      label={item.label}
                      icon={item.icon}
                      indented
                      activeTab={activeTab}
                      onNavigate={navigateTab}
                    />
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        )}

        {hasAnyModulePermission("vacancy") && (
          <PortalNavButton tab="vacancy" label="Vacancy" icon={Briefcase} badge={vacancies.length} activeTab={activeTab} onNavigate={navigateTab} />
        )}
        {hasAnyModulePermission("news") && (
          <PortalNavButton tab="news" label="News & Updates" icon={Newspaper} badge={adminNews.length} activeTab={activeTab} onNavigate={navigateTab} />
        )}
        {hasAnyModulePermission("orders") && (
          <PortalNavButton tab="orders" label="Orders & Inbox" icon={ShoppingBag} badge={pendingOrderCount} activeTab={activeTab} onNavigate={navigateTab} />
        )}
        {hasAnyModulePermission("subscribers") && (
          <PortalNavButton tab="subscribers" label="Subscribers" icon={Mail} badge={subscribers.length} activeTab={activeTab} onNavigate={navigateTab} />
        )}

        {canManageUsersRoles && (
          <div className="pt-2 mt-2 border-t border-slate-200/70 space-y-1">
            <PortalNavButton tab="roles" label="Roles" icon={Shield} badge={adminRoles.length} activeTab={activeTab} onNavigate={navigateTab} />
            <PortalNavButton tab="users" label="Users" icon={Users} badge={adminUsers.length} activeTab={activeTab} onNavigate={navigateTab} />
            {hasPermission("users_roles", "view") && (
              <PortalNavButton tab="audit_logs" label="Audit Log" icon={Activity} badge={auditLogs.length} activeTab={activeTab} onNavigate={navigateTab} />
            )}
          </div>
        )}

        <div className="pt-2 mt-2 border-t border-slate-200/70 space-y-1">
          {canAccessTrash && (
            <PortalNavButton tab="trash" label="Trash / Archive" icon={Archive} badge={trashItems.length} activeTab={activeTab} onNavigate={navigateTab} />
          )}
          <PortalNavButton tab="settings" label="Settings" icon={Settings} activeTab={activeTab} onNavigate={navigateTab} />
        </div>
      </nav>

      {/* Pinned Bottom User Profile Card */}
      <div className="p-3 border-t border-slate-200/80 shrink-0">
        <div className="portal-card rounded-xl p-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg portal-action-btn flex items-center justify-center text-xs font-extrabold shrink-0">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{user.fullName}</div>
              <div className="text-[10px] text-slate-500 truncate">{user.roleName}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              setView("login");
            }}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Helper for ColorPicker + Hex input row in Theme Studio
  const renderColorInput = ({
    label,
    value,
    placeholder,
    onChange,
    disabled,
    helper,
    swatches,
  }: {
    label: string;
    value: string;
    placeholder: string;
    onChange: (next: string) => void;
    disabled?: boolean;
    helper?: string;
    swatches?: string[];
  }) => {
    const pickerValue = isValidHexColor(value) ? value : "#0C4D69";
    return (
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">{label}</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            disabled={disabled}
            value={pickerValue}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="h-9 w-11 rounded-lg cursor-pointer border border-slate-300 bg-white p-0.5 shrink-0 disabled:opacity-50"
          />
          <input
            type="text"
            disabled={disabled}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 h-9 px-3 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20 disabled:opacity-50"
          />
        </div>
        {swatches && swatches.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {swatches.map((hex) => (
              <button
                key={hex}
                type="button"
                disabled={disabled}
                onClick={() => onChange(hex)}
                title={hex}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-md border transition-transform cursor-pointer hover:scale-110 disabled:opacity-50 ${
                  value.toUpperCase() === hex.toUpperCase()
                    ? "ring-2 ring-offset-1 ring-[#0C4D69] border-white"
                    : "border-slate-300"
                }`}
              />
            ))}
          </div>
        )}
        {helper && <p className="text-[11px] text-slate-500 leading-snug">{helper}</p>}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex portal-workspace">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex w-[260px] shrink-0 sticky top-0 h-screen portal-sidebar border-r flex-col z-30">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[82vw] h-full portal-sidebar border-r flex flex-col z-10 shadow-2xl">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Utility Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 lg:px-6 border-b border-slate-200/80 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3">
          {/* Left: Mobile Trigger + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold truncate">
              <span className="text-slate-500 hidden sm:inline truncate">
                {theme.companyName || "EN-TECH S.C"}
              </span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <span className="font-bold portal-page-title truncate">{TAB_TITLES[activeTab]}</span>
            </div>
          </div>

          {/* Center: Ctrl+K Quick Search */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search modules, services, vacancies, users... (Ctrl+K)"
              className="w-full h-9 pl-9 pr-4 rounded-xl border border-slate-200 bg-slate-50/80 text-xs focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20 focus:bg-white"
            />
            {searchFocused && searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-11 portal-card rounded-xl shadow-xl overflow-hidden z-40">
                {quickSearchItems.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-500">No matching records or modules.</div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {quickSearchItems.map((item, idx) => (
                      <button
                        key={`${item.tab}_${idx}`}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          navigateTab(item.tab);
                          setSearchQuery("");
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="text-xs font-bold truncate pr-3">{item.label}</span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {item.category}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Public Site, Bell, Light/Dark Icon Toggle, User Chip */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setView("home")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>

            {(hasAnyModulePermission("orders") || hasPermission("users_roles", "view")) && (
              <button
                type="button"
                onClick={() =>
                  navigateTab(hasAnyModulePermission("orders") ? "orders" : "audit_logs")
                }
                title="Orders & Alerts"
                aria-label="Orders and Alerts"
                className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {pendingOrderCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {pendingOrderCount}
                  </span>
                )}
              </button>
            )}

            {/* Single-Click Light / Dark Icon Toggle */}
            <button
              type="button"
              onClick={() => handleThemeModeToggle(!darkMode)}
              title={darkMode ? "Dark Mode (click for Light Mode)" : "Light Mode (click for Dark Mode)"}
              aria-label={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-all cursor-pointer ${
                darkMode
                  ? "bg-[#0C4D69] text-amber-300 border-[#FAEA07] shadow-xs"
                  : "bg-white text-amber-500 border-slate-200 hover:bg-slate-50 shadow-xs"
              }`}
            >
              {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("settings");
                setSettingsSection("password");
              }}
              className="hidden md:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              title="Account Settings"
            >
              <span className="w-6 h-6 rounded-lg portal-action-btn flex items-center justify-center text-[10px] font-extrabold">
                {getInitials(user.fullName)}
              </span>
              <span className="text-xs font-bold truncate max-w-[110px]">{user.username}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* ==================== DASHBOARD OVERVIEW ==================== */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-extrabold portal-page-title tracking-tight">
                      Enterprise Command Overview
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0C4D69]/10 text-[#0C4D69] border border-[#0C4D69]/20">
                      {user.roleName}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Monitor {theme.companyName || "EN-TECH S.C"} website modules, incoming service orders, open vacancies, and system security.
                  </p>
                </div>
                {canManageTheme && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("settings");
                      setSettingsSection("theme");
                    }}
                    className="px-4 py-2.5 rounded-xl portal-action-btn text-xs font-bold inline-flex items-center gap-2 cursor-pointer shrink-0 shadow-sm"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Open Theme Studio</span>
                  </button>
                )}
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  onClick={() => hasAnyModulePermission("services") && navigateTab("services")}
                  className="portal-card rounded-2xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Service Catalog</div>
                    <div className="text-2xl font-extrabold mt-1 portal-page-title">{services.length}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{coreServices.length} core cards live</div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#0C4D69]/10 text-[#0C4D69] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                </div>

                <div
                  onClick={() => hasAnyModulePermission("orders") && navigateTab("orders")}
                  className="portal-card rounded-2xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Client Service Orders</div>
                    <div className="text-2xl font-extrabold mt-1 portal-page-title">{orders.length}</div>
                    <div className="text-[11px] text-amber-600 font-semibold mt-0.5">
                      {pendingOrderCount} pending review
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                </div>

                <div
                  onClick={() => hasAnyModulePermission("vacancy") && navigateTab("vacancy")}
                  className="portal-card rounded-2xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Active Vacancies</div>
                    <div className="text-2xl font-extrabold mt-1 portal-page-title">
                      {vacancies.filter((v) => v.vacancyType === "new").length}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{vacancies.length} total listings</div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                </div>

                <div
                  onClick={() => hasAnyModulePermission("news") && navigateTab("news")}
                  className="portal-card rounded-2xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">News & Subscribers</div>
                    <div className="text-2xl font-extrabold mt-1 portal-page-title">{adminNews.length}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {subscribers.length} unique email subscribers
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-700 flex items-center justify-center shrink-0">
                    <Newspaper className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Quick Actions & Recent Activity Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 portal-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold portal-page-title">Recent Client Orders</h2>
                    {hasAnyModulePermission("orders") && (
                      <button
                        type="button"
                        onClick={() => navigateTab("orders")}
                        className="text-xs font-bold text-[#0C4D69] hover:underline cursor-pointer"
                      >
                        Manage All
                      </button>
                    )}
                  </div>
                  {orders.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                      No service orders received yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left portal-table">
                        <thead>
                          <tr className="border-b">
                            <th className="py-2.5 pr-3 font-bold uppercase text-[10px]">Client</th>
                            <th className="py-2.5 px-3 font-bold uppercase text-[10px]">Service</th>
                            <th className="py-2.5 pl-3 font-bold uppercase text-[10px]">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {orders.slice(0, 5).map((o) => (
                            <tr key={o.id}>
                              <td className="py-2.5 pr-3 font-semibold">{o.fullName}</td>
                              <td className="py-2.5 px-3 text-slate-600">{o.serviceTitle}</td>
                              <td className="py-2.5 pl-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    o.status === "completed"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : o.status === "in_progress"
                                      ? "bg-blue-100 text-blue-700"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {o.status.replace("_", " ")}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 portal-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold portal-page-title">Quick Launch Actions</h2>
                    <Sparkles className="w-4 h-4 text-[#0C4D69]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {hasPermission("projects", "create") && (
                      <button
                        type="button"
                        onClick={() => {
                          navigateTab("projects");
                          openProjectModal();
                        }}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#0C4D69] text-left cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold">Post Delivered Project</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Category, logo & live link</div>
                      </button>
                    )}
                    {hasPermission("news", "create") && (
                      <button
                        type="button"
                        onClick={() => {
                          navigateTab("news");
                          openNewsModal();
                        }}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#0C4D69] text-left cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold">Post News Update</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Upload cover or link</div>
                      </button>
                    )}
                    {hasPermission("vacancy", "create") && (
                      <button
                        type="button"
                        onClick={() => {
                          navigateTab("vacancy");
                          openVacancyModal();
                        }}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#0C4D69] text-left cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold">Publish Vacancy</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Set start & end dates</div>
                      </button>
                    )}
                    {hasPermission("users_roles", "create") && (
                      <button
                        type="button"
                        onClick={() => {
                          navigateTab("users");
                          openUserModal();
                        }}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#0C4D69] text-left cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold">Create Staff User</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Auto email & SMS creds</div>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("settings");
                        setSettingsSection(canManageTheme ? "theme" : "password");
                      }}
                      className="p-3 rounded-xl border border-slate-200 hover:border-[#0C4D69] text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold">Portal Configuration</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Theme, dark border & security</div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== HERO SECTION ==================== */}
          {activeTab === "hero_section" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Hero Section Slides ({heroSlides.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage homepage hero banners, headlines, CTA routes, and uploaded images.
                  </p>
                </div>
                {hasPermission("hero_section", "create") && (
                  <button
                    onClick={() => openHeroModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Hero Slide
                  </button>
                )}
              </div>

              {hasPermission("hero_section", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {heroPag.paginatedItems.map((slide) => (
                      <div key={slide.id} className="portal-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                        <div className="flex gap-3.5">
                          <img
                            src={resolveAssetUrl(slide.imageUrl || `/assets/image/hero_slide${slide.id}.jpg`)}
                            alt={slide.title}
                            className="w-24 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                                {slide.badge}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">
                                Order #{slide.sortOrder ?? slide.id} • {slide.actionRoute || "service-web"}
                              </span>
                            </div>
                            <h3 className="font-bold text-sm mt-1.5 line-clamp-1">{slide.title}</h3>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{slide.subtitle}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2 border-t border-slate-200/70">
                          {hasPermission("hero_section", "edit") && (
                            <button
                              onClick={() => openHeroModal(slide)}
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                          )}
                          {hasPermission("hero_section", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Move Hero Slide to Archive?",
                                  message: `Soft-delete hero slide "${slide.title}"? You can restore it anytime from Trash / Archive.`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/hero-slides/${slide.id}`,
                                      "DELETE",
                                      undefined,
                                      "Hero slide moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-red-300 text-red-600 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...heroPag} darkMode={darkMode} label="slides" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Hero Section.
                </p>
              )}
            </div>
          )}

          {/* ==================== CORE SERVICES ==================== */}
          {activeTab === "core_services" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Our Core Services ({coreServices.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage service showcase cards displayed on the home page.</p>
                </div>
                {hasPermission("core_services", "create") && (
                  <button
                    onClick={() => openCoreServiceModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Core Service
                  </button>
                )}
              </div>

              {hasPermission("core_services", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {coreServicesPag.paginatedItems.map((item) => (
                      <div key={item.id} className="portal-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                        <div className="flex gap-3.5">
                          <img
                            src={resolveAssetUrl(item.imageUrl)}
                            alt={item.title}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                              {item.badge}
                            </span>
                            <h3 className="font-bold text-sm mt-1.5">{item.title}</h3>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.description}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2 border-t border-slate-200/70">
                          {hasPermission("core_services", "edit") && (
                            <button
                              onClick={() => openCoreServiceModal(item)}
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                          )}
                          {hasPermission("core_services", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Move Core Service to Archive?",
                                  message: `Are you sure you want to soft-delete "${item.title}"? You can restore it later from Trash / Archive.`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/core-services/${item.id}`,
                                      "DELETE",
                                      undefined,
                                      "Core service moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-red-300 text-red-600 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...coreServicesPag} darkMode={darkMode} label="core services" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Core Services.
                </p>
              )}
            </div>
          )}

          {/* ==================== PARTNERS ==================== */}
          {activeTab === "partners" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Our Technology Partners ({partners.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage partner brands and links.</p>
                </div>
                {hasPermission("partners", "create") && (
                  <button
                    onClick={() => openPartnerModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Partner
                  </button>
                )}
              </div>

              {hasPermission("partners", "view") ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {partnersPag.paginatedItems.map((p) => (
                      <div
                        key={p.id || p.slug}
                        className="portal-card rounded-2xl p-4 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate">{p.name}</div>
                          <div className="text-[11px] font-mono text-slate-500 truncate">{p.slug}</div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          {hasPermission("partners", "edit") && (
                            <button
                              onClick={() => openPartnerModal(p)}
                              className="p-1.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50"
                              title="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {hasPermission("partners", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Partner?",
                                  message: `Move "${p.name}" to Trash / Archive?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/partners/${p.id || p.slug}`,
                                      "DELETE",
                                      undefined,
                                      "Partner moved to archive."
                                    );
                                  },
                                })
                              }
                              className="p-1.5 border border-red-200 text-red-600 rounded-lg cursor-pointer hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...partnersPag} darkMode={darkMode} label="partners" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Partners.
                </p>
              )}
            </div>
          )}

          {/* ==================== MANAGEMENT ==================== */}
          {activeTab === "management" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Meet Our Management ({management.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage leadership team profiles and portraits.</p>
                </div>
                {hasPermission("management", "create") && (
                  <button
                    onClick={() => openManagementModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Member
                  </button>
                )}
              </div>

              {hasPermission("management", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {managementPag.paginatedItems.map((m) => (
                      <div key={String(m.id)} className="portal-card rounded-2xl p-4 flex justify-between gap-3">
                        <div className="flex gap-3 min-w-0">
                          <img
                            src={resolveAssetUrl(m.imageUrl || "/assets/image/sosina.png")}
                            alt={m.name}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="min-w-0">
                            <h3 className="font-bold text-sm truncate">{m.name}</h3>
                            <p className="text-[11px] font-mono text-[#0C4D69] truncate">{m.role}</p>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{m.bio}</p>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          {hasPermission("management", "edit") && (
                            <button
                              onClick={() => openManagementModal(m)}
                              className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission("management", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Management Member?",
                                  message: `Soft-delete "${m.name}" from the leadership team?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/management/${m.id}`,
                                      "DELETE",
                                      undefined,
                                      "Member moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-2.5 py-1 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...managementPag} darkMode={darkMode} label="members" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Management.
                </p>
              )}
            </div>
          )}

          {/* ==================== WHY CHOOSE ==================== */}
          {activeTab === "why_choose" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Why Choose En-Tech S.C ({whyChoose.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Highlight key competitive benefits.</p>
                </div>
                {hasPermission("why_choose", "create") && (
                  <button
                    onClick={() => openWhyChooseModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Benefit Card
                  </button>
                )}
              </div>

              {hasPermission("why_choose", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {whyChoosePag.paginatedItems.map((b) => (
                      <div key={String(b.id)} className="portal-card rounded-2xl p-4 space-y-2 flex flex-col justify-between">
                        <div>
                          <h3 className="font-bold text-sm">{b.title}</h3>
                          <p className="text-xs text-slate-600 mt-1">{b.description}</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          {hasPermission("why_choose", "edit") && (
                            <button
                              onClick={() => openWhyChooseModal(b)}
                              className="px-3 py-1 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission("why_choose", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Benefit Card?",
                                  message: `Soft-delete "${b.title}"?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/why-choose/${b.id}`,
                                      "DELETE",
                                      undefined,
                                      "Benefit card moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...whyChoosePag} darkMode={darkMode} label="benefits" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Why Choose.
                </p>
              )}
            </div>
          )}

          {/* ==================== CORE VALUES ==================== */}
          {activeTab === "core_values" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Our Core Values ({coreValues.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage English & Amharic company values.</p>
                </div>
                {hasPermission("core_values", "create") && (
                  <button
                    onClick={() => openCoreValueModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Core Value
                  </button>
                )}
              </div>

              {hasPermission("core_values", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {coreValuesPag.paginatedItems.map((cv) => (
                      <div key={cv.id} className="portal-card rounded-2xl p-4 space-y-2 flex flex-col justify-between">
                        <div>
                          <h3 className="font-bold text-sm">
                            {cv.title} {cv.amharicTitle ? `| ${cv.amharicTitle}` : ""}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1">{cv.description}</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          {hasPermission("core_values", "edit") && (
                            <button
                              onClick={() => openCoreValueModal(cv)}
                              className="px-3 py-1 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission("core_values", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Core Value?",
                                  message: `Soft-delete "${cv.title}"?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/core-values/${cv.id}`,
                                      "DELETE",
                                      undefined,
                                      "Core value moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...coreValuesPag} darkMode={darkMode} label="core values" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Core Values.
                </p>
              )}
            </div>
          )}

          {/* ==================== SERVICES & DEDICATED PAGES ==================== */}
          {activeTab === "services" && (
            <div className="space-y-6">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Services Catalog ({services.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage service packages and dedicated service landing pages.
                  </p>
                </div>
                {hasPermission("services", "create") && (
                  <button
                    onClick={() => openServiceModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Service Package
                  </button>
                )}
              </div>

              {hasPermission("services", "view") ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {servicesPag.paginatedItems.map((s) => (
                      <div key={s.id} className="portal-card rounded-2xl p-4 space-y-2 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69] font-bold">
                              {s.category}
                            </span>
                            <span className="text-xs font-mono font-bold">{s.priceEst}</span>
                          </div>
                          <h3 className="font-bold text-sm mt-2">{s.title}</h3>
                          <p className="text-xs text-slate-600 mt-1">{s.shortDesc}</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          {hasPermission("services", "edit") && (
                            <button
                              onClick={() => openServiceModal(s)}
                              className="px-3 py-1 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission("services", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Service Package?",
                                  message: `Soft-delete "${s.title}"?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/services/${s.id}`,
                                      "DELETE",
                                      undefined,
                                      "Service package moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...servicesPag} darkMode={darkMode} label="packages" />

                  <div className="portal-card rounded-2xl p-5 space-y-4">
                    <h3 className="text-base font-extrabold portal-page-title">Dedicated Service Pages</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(["web-dev", "website-dev", "graphics", "erp-system"] as const).map((cat) => {
                        const d = detailedServices[cat];
                        if (!d) return null;
                        return (
                          <div
                            key={cat}
                            className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={resolveAssetUrl(d.bannerImage)}
                                alt={d.title}
                                className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                              <div className="min-w-0">
                                <div className="text-[10px] font-mono uppercase text-slate-500">{cat}</div>
                                <div className="font-bold text-sm truncate">{d.title}</div>
                              </div>
                            </div>
                            {hasPermission("services", "edit") && (
                              <button
                                onClick={() => openServiceDetailModal(cat)}
                                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50 shrink-0"
                              >
                                Edit Page
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Services.
                </p>
              )}
            </div>
          )}

          {/* ==================== DELIVERED PROJECTS ==================== */}
          {activeTab === "projects" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Successfully Delivered Projects ({deliveredProjects.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Showcase completed client deployments across ERP, Software, Web Apps, Websites, Systems, and Graphics Design.
                  </p>
                </div>
                {hasPermission("projects", "create") && (
                  <button
                    type="button"
                    onClick={() => openProjectModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Post Delivered Project
                  </button>
                )}
              </div>

              {hasPermission("projects", "view") ? (
                <>
                  {/* Category & Search Toolbar */}
                  <div className="portal-card rounded-2xl p-4 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {["All", ...availableProjectCategories].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setProjectCatFilter(cat);
                              setProjectSubCatFilter("All");
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              projectCatFilter === cat
                                ? "portal-action-btn"
                                : "border border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <div className="relative w-full md:w-64 shrink-0">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={projectSearch}
                          onChange={(e) => setProjectSearch(e.target.value)}
                          placeholder="Search title, company, stack..."
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20"
                        />
                      </div>
                    </div>

                    {projectCatFilter === "Graphics Design" && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80">
                        <span className="text-[11px] font-bold text-slate-500 mr-1">Graphics Sub-Category:</span>
                        {["All", ...GRAPHICS_PROJECT_SUBCATEGORIES].map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setProjectSubCatFilter(sub)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                              projectSubCatFilter === sub
                                ? "bg-[#0C4D69] text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {sub === "All" ? "All Graphics" : sub}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {filteredAdminProjects.length === 0 ? (
                    <div className="portal-card rounded-2xl p-10 text-center text-xs text-slate-500">
                      No delivered projects match the current filter.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {projectsPag.paginatedItems.map((proj) => (
                          <div
                            key={proj.id}
                            className="portal-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="flex gap-3.5">
                              <div className="relative w-24 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                                <img
                                  src={resolveAssetUrl(proj.imageUrl)}
                                  alt={proj.projectTitle}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                                {proj.companyLogo && (
                                  <img
                                    src={resolveAssetUrl(proj.companyLogo)}
                                    alt={proj.companyName}
                                    referrerPolicy="no-referrer"
                                    className="absolute bottom-1 right-1 w-6 h-6 rounded-md object-contain bg-white/95 p-0.5 border border-slate-200 shadow-xs"
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                  />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                                    {proj.category}
                                    {proj.subCategory ? ` · ${proj.subCategory}` : ""}
                                  </span>
                                  {proj.featured && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                                      Featured
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-bold text-sm truncate">{proj.projectTitle}</h3>
                                <p className="text-[11px] font-semibold text-slate-600">
                                  {proj.companyName} · Delivered {formatReadableDate(proj.deliveryDate)}
                                </p>
                                <p className="text-xs text-slate-600 line-clamp-2">{proj.description}</p>
                                {proj.deployLink && (
                                  <a
                                    href={proj.deployLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0C4D69] hover:underline pt-0.5"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Live Deployment
                                  </a>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                              <div className="text-[10px] font-mono text-slate-500 truncate">
                                {(proj.technologies || []).join(" · ") || proj.clientSector || "Enterprise Delivery"}
                              </div>
                              <div className="flex gap-2 shrink-0">
                                {hasPermission("projects", "edit") && (
                                  <button
                                    type="button"
                                    onClick={() => openProjectModal(proj)}
                                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit
                                  </button>
                                )}
                                {hasPermission("projects", "delete") && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      askConfirm({
                                        title: "Archive Delivered Project?",
                                        message: `Soft-delete "${proj.projectTitle}" (${proj.companyName})? You can restore it anytime from Trash / Archive.`,
                                        confirmLabel: "Soft Delete",
                                        tone: "danger",
                                        onConfirm: async () => {
                                          await apiMutate(
                                            `/api/admin/projects/${proj.id}`,
                                            "DELETE",
                                            undefined,
                                            "Delivered project moved to archive."
                                          );
                                        },
                                      })
                                    }
                                    className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <RecordPagination {...projectsPag} darkMode={darkMode} label="projects" />
                    </>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Delivered Projects.
                </p>
              )}
            </div>
          )}

          {/* ==================== VACANCY ==================== */}
          {activeTab === "vacancy" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Vacancy & Recruitment ({vacancies.length} Listings · {vacancyApps.length} Online Applications)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Publish positions as Online or In Person, set start & end dates, and review submitted applicant CVs.
                  </p>
                </div>
                {hasPermission("vacancy", "create") && (
                  <button
                    onClick={() => openVacancyModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Post New Vacancy
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVacancySubTab("listings")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                    vacancySubTab === "listings"
                      ? "portal-action-btn"
                      : "portal-card hover:bg-slate-50"
                  }`}
                >
                  Vacancy Listings ({vacancies.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVacancySubTab("applications")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                    vacancySubTab === "applications"
                      ? "portal-action-btn"
                      : "portal-card hover:bg-slate-50"
                  }`}
                >
                  Online Applications ({vacancyApps.length})
                </button>
              </div>

              {hasPermission("vacancy", "view") ? (
                vacancySubTab === "listings" ? (
                  <>
                    <div className="space-y-3">
                      {vacanciesPag.paginatedItems.map((v) => (
                        <div
                          key={v.id}
                          className="portal-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm">{v.title}</h3>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69] font-bold">
                                {v.vacancyNumber}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  v.vacancyType === "new" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {v.vacancyType === "new" ? "New Vacancy" : "Past Vacancy"}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  (v.applyIn || "Online") === "Online"
                                    ? "bg-cyan-100 text-cyan-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                Apply In: {v.applyIn || "Online"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              {v.placeOfWork} • {v.status}
                              {v.applyInstructions ? ` • ${v.applyInstructions}` : ""}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold pt-1">
                              <span className="inline-flex items-center gap-1 text-[#0C4D69]">
                                <Calendar className="w-3.5 h-3.5" />
                                Start: {formatReadableDate(v.startDate)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-red-600">
                                <Calendar className="w-3.5 h-3.5" />
                                End: {formatReadableDate(v.endDate)}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            {hasPermission("vacancy", "edit") && (
                              <button
                                onClick={() => openVacancyModal(v)}
                                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                              >
                                Edit
                              </button>
                            )}
                            {hasPermission("vacancy", "delete") && (
                              <button
                                onClick={() =>
                                  askConfirm({
                                    title: "Archive Vacancy?",
                                    message: `Soft-delete "${v.title}" (${v.vacancyNumber})?`,
                                    confirmLabel: "Soft Delete",
                                    tone: "danger",
                                    onConfirm: async () => {
                                      await apiMutate(
                                        `/api/admin/vacancies/${v.id}`,
                                        "DELETE",
                                        undefined,
                                        "Vacancy moved to archive."
                                      );
                                    },
                                  })
                                }
                                className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <RecordPagination {...vacanciesPag} darkMode={darkMode} label="vacancies" />
                  </>
                ) : (
                  <div className="portal-card rounded-2xl p-5 space-y-4">
                    {vacancyApps.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        No online job applications have been submitted yet.
                      </p>
                    ) : (
                      <>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-xs text-left portal-table">
                            <thead className="bg-slate-50/90 border-b">
                              <tr>
                                <th className="py-2.5 px-3 font-black uppercase text-[10px]">Applicant</th>
                                <th className="py-2.5 px-3 font-black uppercase text-[10px]">Position</th>
                                <th className="py-2.5 px-3 font-black uppercase text-[10px]">Submitted</th>
                                <th className="py-2.5 px-3 font-black uppercase text-[10px]">Status</th>
                                <th className="py-2.5 px-3 font-black uppercase text-[10px] text-right">CV & Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {vacancyAppsPag.paginatedItems.map((app) => (
                                <tr key={app.id} className="hover:bg-slate-50/70">
                                  <td className="py-3 px-3">
                                    <div className="font-bold text-sm">{app.fullName}</div>
                                    <div className="text-[11px] text-slate-600">
                                      {app.email} • {app.phone}
                                    </div>
                                    <div className="text-[10px] font-mono text-emerald-700 mt-0.5">
                                      Terms Agreed • Ref {app.id}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="font-bold">{app.vacancyTitle}</div>
                                    <div className="text-[10px] font-mono text-slate-500">{app.vacancyNumber}</div>
                                  </td>
                                  <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                                    {new Date(app.submittedAt).toLocaleString()}
                                  </td>
                                  <td className="py-3 px-3">
                                    <select
                                      disabled={!hasPermission("vacancy", "edit")}
                                      value={app.status}
                                      onChange={(e) =>
                                        apiMutate(
                                          `/api/admin/vacancy-applications/${app.id}`,
                                          "PATCH",
                                          { status: e.target.value },
                                          "Application status updated."
                                        )
                                      }
                                      className="h-8 px-2.5 border border-slate-300 rounded-lg text-xs font-bold capitalize"
                                    >
                                      <option value="pending">Pending</option>
                                      <option value="shortlisted">Shortlisted</option>
                                      <option value="interview">Interview</option>
                                      <option value="rejected">Rejected</option>
                                    </select>
                                  </td>
                                  <td className="py-3 px-3 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadCv(app)}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                        CV ({Math.max(1, Math.round(app.cvSizeBytes / 1024))} KB)
                                      </button>
                                      {hasPermission("vacancy", "delete") && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            askConfirm({
                                              title: "Archive Application?",
                                              message: `Soft-delete application from ${app.fullName} for ${app.vacancyTitle}?`,
                                              confirmLabel: "Soft Delete",
                                              tone: "danger",
                                              onConfirm: async () => {
                                                await apiMutate(
                                                  `/api/admin/vacancy-applications/${app.id}`,
                                                  "DELETE",
                                                  undefined,
                                                  "Application moved to archive."
                                                );
                                              },
                                            })
                                          }
                                          className="px-2.5 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                                        >
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <RecordPagination {...vacancyAppsPag} darkMode={darkMode} label="applications" />
                      </>
                    )}
                  </div>
                )
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Vacancies.
                </p>
              )}
            </div>
          )}

          {/* ==================== NEWS ==================== */}
          {activeTab === "news" && (
            <div className="space-y-5">
              <div className="portal-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title">
                    Website News & Announcements ({adminNews.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Create, publish, or archive company news updates.</p>
                </div>
                {hasPermission("news", "create") && (
                  <button
                    onClick={() => openNewsModal()}
                    className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Post News
                  </button>
                )}
              </div>

              {hasPermission("news", "view") ? (
                <>
                  <div className="space-y-3">
                    {newsPag.paginatedItems.map((n) => (
                      <div
                        key={n.id}
                        className="portal-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolveAssetUrl(n.imageUrl)}
                            alt={n.title}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                                {n.category}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  n.published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {n.published ? "Published" : "Draft"}
                              </span>
                            </div>
                            <h3 className="font-bold text-sm mt-1 truncate">{n.title}</h3>
                            <p className="text-xs text-slate-600 line-clamp-1">{n.summary}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          {hasPermission("news", "edit") && (
                            <button
                              onClick={() => openNewsModal(n)}
                              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission("news", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive News Article?",
                                  message: `Soft-delete "${n.title}"?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/news/${n.id}`,
                                      "DELETE",
                                      undefined,
                                      "News article moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...newsPag} darkMode={darkMode} label="news articles" />
                </>
              ) : (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for News.
                </p>
              )}
            </div>
          )}

          {/* ==================== SUBSCRIBERS ==================== */}
          {activeTab === "subscribers" && (
            <div className="portal-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xl font-extrabold portal-page-title">
                  Newsletter Subscribers ({subscribers.length})
                </h2>
                <span className="text-[11px] font-mono text-slate-500">One-time email protection active</span>
              </div>
              {!hasPermission("subscribers", "view") ? (
                <p className="text-xs text-slate-500 py-6">You do not have View permission for Subscribers.</p>
              ) : subscribers.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No newsletter subscribers yet.</p>
              ) : (
                <>
                  <div className="divide-y border border-slate-200 rounded-xl portal-table">
                    {subscribersPag.paginatedItems.map((s) => (
                      <div key={s.id} className="p-3.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold">{s.email}</div>
                          <div className="text-[10px] text-slate-500">
                            Subscribed: {new Date(s.subscribedAt).toLocaleString()}
                          </div>
                        </div>
                        {hasPermission("subscribers", "delete") && (
                          <button
                            onClick={() =>
                              askConfirm({
                                title: "Archive Subscriber?",
                                message: `Soft-delete subscriber ${s.email}? Duplicate-email protection remains intact.`,
                                confirmLabel: "Soft Delete",
                                tone: "danger",
                                onConfirm: async () => {
                                  await apiMutate(
                                    `/api/admin/subscribers/${s.id}`,
                                    "DELETE",
                                    undefined,
                                    "Subscriber moved to archive."
                                  );
                                },
                              })
                            }
                            className="px-2.5 py-1 border border-red-200 text-red-600 rounded-lg font-bold cursor-pointer hover:bg-red-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...subscribersPag} darkMode={darkMode} label="subscribers" />
                </>
              )}
            </div>
          )}

          {/* ==================== ORDERS & INBOX ==================== */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              {!hasPermission("orders", "view") ? (
                <p className="text-xs text-slate-500 p-6 portal-card rounded-2xl">
                  You do not have View permission for Orders & Inbox.
                </p>
              ) : (
                <>
                  <div className="portal-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-xl font-extrabold portal-page-title">
                      Client Service Orders ({orders.length})
                    </h2>
                    {orders.length === 0 ? (
                      <p className="text-xs text-slate-500">No service orders submitted yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {ordersPag.paginatedItems.map((o) => (
                          <div
                            key={o.id}
                            className="p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="font-bold text-sm">
                                {o.serviceTitle} — {o.fullName}
                              </div>
                              <div className="text-slate-600">
                                {o.email} • {o.phone}
                              </div>
                              <p className="text-slate-600 mt-1">{o.details}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                disabled={!hasPermission("orders", "edit")}
                                value={o.status}
                                onChange={(e) =>
                                  apiMutate(
                                    `/api/admin/orders/${o.id}`,
                                    "PATCH",
                                    { status: e.target.value },
                                    "Order status updated!"
                                  )
                                }
                                className="px-3 py-1.5 border border-slate-300 rounded-lg font-bold disabled:opacity-60"
                              >
                                <option value="pending">Pending</option>
                                <option value="in_progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                              {hasPermission("orders", "delete") && (
                                <button
                                  onClick={() =>
                                    askConfirm({
                                      title: "Archive Service Order?",
                                      message: `Soft-delete order from "${o.fullName}" for "${o.serviceTitle}"?`,
                                      confirmLabel: "Soft Delete",
                                      tone: "danger",
                                      onConfirm: async () => {
                                        await apiMutate(
                                          `/api/admin/orders/${o.id}`,
                                          "DELETE",
                                          undefined,
                                          "Order moved to archive."
                                        );
                                      },
                                    })
                                  }
                                  className="px-2.5 py-1.5 border border-red-200 text-red-600 rounded-lg font-bold cursor-pointer hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <RecordPagination {...ordersPag} darkMode={darkMode} label="orders" />
                      </div>
                    )}
                  </div>

                  <div className="portal-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-xl font-extrabold portal-page-title">
                      Contact Messages ({contacts.length})
                    </h2>
                    {contacts.length === 0 ? (
                      <p className="text-xs text-slate-500">No contact messages yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {contactsPag.paginatedItems.map((c) => (
                          <div
                            key={c.id}
                            className="p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="font-bold text-sm">
                                {c.name} ({c.email})
                              </div>
                              {c.phone && <div className="text-slate-500">{c.phone}</div>}
                              <p className="text-slate-700 mt-1">{c.message}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                disabled={!hasPermission("orders", "edit")}
                                value={c.status}
                                onChange={(e) =>
                                  apiMutate(
                                    `/api/admin/contacts/${c.id}`,
                                    "PATCH",
                                    { status: e.target.value },
                                    "Message status updated!"
                                  )
                                }
                                className="px-3 py-1.5 border border-slate-300 rounded-lg font-bold disabled:opacity-60"
                              >
                                <option value="new">New</option>
                                <option value="reviewed">Reviewed</option>
                                <option value="resolved">Resolved</option>
                              </select>
                              {hasPermission("orders", "delete") && (
                                <button
                                  onClick={() =>
                                    askConfirm({
                                      title: "Archive Contact Message?",
                                      message: `Soft-delete message from "${c.name}"?`,
                                      confirmLabel: "Soft Delete",
                                      tone: "danger",
                                      onConfirm: async () => {
                                        await apiMutate(
                                          `/api/admin/contacts/${c.id}`,
                                          "DELETE",
                                          undefined,
                                          "Message moved to archive."
                                        );
                                      },
                                    })
                                  }
                                  className="px-2.5 py-1.5 border border-red-200 text-red-600 rounded-lg font-bold cursor-pointer hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <RecordPagination {...contactsPag} darkMode={darkMode} label="messages" />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ==================== ROLES ==================== */}
          {activeTab === "roles" && (
            <div className="portal-card rounded-2xl p-6 space-y-5">
              {!hasPermission("users_roles", "view") ? (
                <p className="text-xs text-slate-500">You do not have View permission for Roles.</p>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold portal-page-title">
                        Roles & Granular Permissions ({adminRoles.length})
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Assign View, Create, Edit, and Delete rights for every portal module.
                      </p>
                    </div>
                    {hasPermission("users_roles", "create") && (
                      <button
                        onClick={() => openRoleModal()}
                        className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        Create Role
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {rolesPag.paginatedItems.map((r) => (
                      <div
                        key={r.id}
                        className="p-4 border border-slate-200 rounded-xl text-xs flex justify-between items-start gap-2"
                      >
                        <div>
                          <div className="font-bold text-sm">{r.name}</div>
                          {r.description && <div className="text-[11px] text-slate-600 mt-0.5">{r.description}</div>}
                          <div className="text-[11px] font-mono text-[#0C4D69] mt-1.5">
                            {normalizePermissionsForUI(r.permissions).length} granular permissions
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          {hasPermission("users_roles", "edit") && (
                            <button
                              type="button"
                              onClick={() => openRoleModal(r)}
                              className="px-2.5 py-1 border border-slate-200 rounded-lg font-bold cursor-pointer hover:bg-slate-50"
                            >
                              Edit
                            </button>
                          )}
                          {!r.isSystem && hasPermission("users_roles", "delete") && (
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: "Archive Role?",
                                  message: `Soft-delete role "${r.name}"?`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/roles/${r.id}`,
                                      "DELETE",
                                      undefined,
                                      "Role moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-2.5 py-1 border border-red-200 text-red-600 rounded-lg font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...rolesPag} darkMode={darkMode} label="roles" />
                </>
              )}
            </div>
          )}

          {/* ==================== USERS ==================== */}
          {activeTab === "users" && (
            <div className="portal-card rounded-2xl p-6 space-y-5">
              {!hasPermission("users_roles", "view") ? (
                <p className="text-xs text-slate-500">You do not have View permission for Users.</p>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold portal-page-title">Users ({adminUsers.length})</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Creating a user generates a 7-character mixed temporary password and dispatches credentials to email & Ethiopian phone.
                      </p>
                    </div>
                    {hasPermission("users_roles", "create") && (
                      <button
                        onClick={() => openUserModal()}
                        className="px-4 py-2.5 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        Create User
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {usersPag.paginatedItems.map((u) => (
                      <div
                        key={u.id}
                        className="p-4 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm">{u.fullName}</span>
                            <span className="font-mono bg-[#0C4D69]/10 text-[#0C4D69] px-2 py-0.5 rounded font-bold">
                              @{u.username}
                            </span>
                            <span className="portal-action-btn px-2 py-0.5 rounded font-bold">{u.roleName}</span>
                            {u.mustChangePassword && (
                              <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold">
                                Must Change Password
                              </span>
                            )}
                          </div>
                          <div className="text-slate-600">
                            {u.email} • {u.phone}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {hasPermission("users_roles", "edit") && (
                            <>
                              <button
                                onClick={() => openUserModal(u)}
                                className="px-3 py-1.5 border border-slate-300 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                onClick={() =>
                                  apiMutate(`/api/admin/users/${u.id}/toggle-otp`, "PATCH", {
                                    otpEnabled: !u.otpEnabled,
                                  })
                                }
                                className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                                  u.otpEnabled
                                    ? "bg-emerald-50 border-emerald-400 text-emerald-700"
                                    : "bg-slate-50 border-slate-300 text-slate-600"
                                }`}
                              >
                                OTP: {u.otpEnabled ? "ON" : "OFF"}
                              </button>
                              <button
                                onClick={() => openResetPwModal(u)}
                                className="px-3 py-1.5 border border-slate-300 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Reset Password
                              </button>
                            </>
                          )}
                          {u.id !== user.id && hasPermission("users_roles", "delete") && (
                            <button
                              onClick={() =>
                                askConfirm({
                                  title: "Archive User Account?",
                                  message: `Soft-delete user @${u.username} (${u.fullName})? They will no longer be able to sign in until restored.`,
                                  confirmLabel: "Soft Delete",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/users/${u.id}`,
                                      "DELETE",
                                      undefined,
                                      "User moved to archive."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg font-bold cursor-pointer hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <RecordPagination {...usersPag} darkMode={darkMode} label="users" />
                </>
              )}
            </div>
          )}

          {/* ==================== AUDIT LOG ==================== */}
          {activeTab === "audit_logs" && (
            <div className="portal-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold portal-page-title flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#0C4D69]" />
                    <span>Enterprise Audit Log ({filteredAuditLogs.length})</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Immutable UTC log of creations, edits, soft-deletes, logins, OTP events, permission denials, and settings updates with Actor, Target, Source IP/Device & Metadata.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded font-bold ${
                      smtpConfigured
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    SMTP: {smtpConfigured ? "Live Gmail Active" : "App Password Missing"}
                  </span>
                  <button
                    type="button"
                    onClick={() => loadProtectedData()}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filter by event, actor, action, target, IP, device, event ID..."
                    className="w-full h-9 pl-9 pr-3 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20"
                  />
                </div>
                <select
                  value={auditResultFilter}
                  onChange={(e) => setAuditResultFilter(e.target.value as "all" | "success" | "failed")}
                  className="h-9 px-3 border border-slate-300 rounded-xl text-xs font-bold"
                >
                  <option value="all">All Results</option>
                  <option value="success">Success Only</option>
                  <option value="failed">Failed Only</option>
                </select>
                <select
                  value={auditSeverityFilter}
                  onChange={(e) => setAuditSeverityFilter(e.target.value as "all" | "info" | "warning" | "critical")}
                  className="h-9 px-3 border border-slate-300 rounded-xl text-xs font-bold"
                >
                  <option value="all">All Severities</option>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              {filteredAuditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 py-10 text-center border border-dashed border-slate-200 rounded-xl">
                  No audit events match your current filters.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-left portal-table">
                      <thead className="bg-slate-50/90 border-b">
                        <tr>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Timestamp (UTC)</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Event & Action</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Actor</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Target</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Source (IP & Device)</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px]">Result</th>
                          <th className="py-2.5 px-3 font-black uppercase text-[10px] text-right">Metadata</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {auditPag.paginatedItems.map((entry) => {
                          const utcLabel = `${new Date(entry.timestamp).toISOString().replace("T", " ").slice(0, 19)} UTC`;
                          const severity = entry.metadata?.severity || "info";
                          return (
                            <tr key={entry.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                                {utcLabel}
                              </td>
                              <td className="py-2.5 px-3 min-w-[200px]">
                                <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                                  {entry.eventType}
                                </span>
                                <div className="font-semibold mt-1 text-xs">{entry.action}</div>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="font-bold">{entry.actor?.fullName || entry.actor?.username || "System"}</div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  @{entry.actor?.username || "system"} • {entry.actor?.roleName || entry.actor?.type}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-mono text-[10px] uppercase text-slate-500">
                                  {entry.target?.resourceType}
                                </div>
                                <div className="font-semibold text-xs truncate max-w-[160px]">
                                  {entry.target?.label || entry.target?.resourceId || "-"}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-mono text-[11px] font-bold">{entry.source?.ip || "unknown"}</div>
                                <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                                  {entry.source?.device || "Unknown Device"}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    entry.result === "success"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {entry.result}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                      severity === "critical"
                                        ? "bg-red-100 text-red-700"
                                        : severity === "warning"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {severity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAuditLog(entry)}
                                    className="px-2 py-1 border border-slate-300 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                                    title="Inspect Full Audit Metadata"
                                  >
                                    <Eye className="w-3 h-3" />
                                    Inspect
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <RecordPagination {...auditPag} darkMode={darkMode} label="audit events" />
                </>
              )}
            </div>
          )}

          {/* ==================== TRASH / ARCHIVE ==================== */}
          {activeTab === "trash" && (
            <div className="space-y-4">
              <div className="portal-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold portal-page-title">
                      Trash / Archive ({trashItems.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Soft-deleted records live here safely. Restore items anytime, or permanently delete archived records without affecting database tables.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowSqlDeleteGuide((prev) => !prev)}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
                    >
                      <Database className="w-3.5 h-3.5" />
                      {showSqlDeleteGuide ? "Hide SQL Record Guide" : "How to Delete Records Only (SQL)"}
                    </button>
                    {trashItems.length > 0 && user.roleId === "role_super_admin" && (
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: "Purge All Archived Records?",
                            message: `Permanently delete all ${trashItems.length} archived records? Tables and active data remain untouched, and system roles cannot be removed.`,
                            confirmLabel: "Purge Archived Rows",
                            tone: "danger",
                            onConfirm: async () => {
                              await apiMutate(
                                "/api/admin/trash",
                                "DELETE",
                                undefined,
                                "Archived records permanently deleted."
                              );
                            },
                          })
                        }
                        className="px-3 py-1.5 border border-red-300 bg-red-50 text-red-700 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Purge All Archived
                      </button>
                    )}
                  </div>
                </div>
                {trashItems.length === 0 ? (
                  <p className="text-xs text-slate-500 py-10 text-center">No soft-deleted items in archive.</p>
                ) : (
                  <>
                    <div className="divide-y border border-slate-200 rounded-xl portal-table">
                      {trashPag.paginatedItems.map((item) => (
                        <div
                          key={`${item.entity}_${item.id}`}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#0C4D69]/10 text-[#0C4D69]">
                                {item.entity.replace(/_/g, " ")}
                              </span>
                              <span className="font-bold text-sm">{item.label}</span>
                              <span className="text-[10px] font-mono text-slate-400">#{item.id}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Archived on: {new Date(item.deletedAt).toLocaleString()}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: "Restore Archived Item?",
                                  message: `Restore "${item.label}" back to active listings?`,
                                  confirmLabel: "Restore Item",
                                  tone: "primary",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      "/api/admin/restore",
                                      "POST",
                                      { entity: item.entity, id: item.id },
                                      "Item restored successfully!"
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-slate-300 bg-white text-[#0C4D69] rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restore
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: "Permanently Delete Record?",
                                  message: `Remove record "${item.label}" permanently from the ${item.entity.replace(/_/g, " ")} table? The table structure and other records stay intact.`,
                                  confirmLabel: "Delete Record Only",
                                  tone: "danger",
                                  onConfirm: async () => {
                                    await apiMutate(
                                      `/api/admin/trash/${encodeURIComponent(item.entity)}/${encodeURIComponent(item.id)}`,
                                      "DELETE",
                                      undefined,
                                      "Record permanently deleted."
                                    );
                                  },
                                })
                              }
                              className="px-3 py-1.5 border border-red-200 bg-red-50 text-red-700 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete Permanently
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <RecordPagination {...trashPag} darkMode={darkMode} label="archived items" />
                  </>
                )}
              </div>

              {showSqlDeleteGuide && (
                <div className="portal-card rounded-2xl p-6 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold portal-page-title flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#0C4D69]" />
                      How to Delete Records Only From Each Table (Tables Preserved)
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                      ROW-LEVEL DELETE ONLY
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Use the <strong>Delete Permanently</strong> action above for UI cleanup, or run row-scoped{" "}
                    <code>DELETE FROM ... WHERE ...;</code> SQL queries against PostgreSQL (never <code>DROP TABLE</code>):
                  </p>
                  <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto leading-relaxed">{`-- Relational Entity Tables (delete specific record by id, or all records with WHERE id IS NOT NULL)
DELETE FROM users WHERE id = '<user_id>' AND username <> 'superadmin';
DELETE FROM roles WHERE id = '<role_id>' AND is_system = FALSE;
DELETE FROM vacancy_applications WHERE id = '<application_id>';
DELETE FROM newsletter_subscribers WHERE id = '<subscriber_id>';
DELETE FROM service_orders WHERE id = '<order_id>';
DELETE FROM contact_messages WHERE id = '<contact_id>';
DELETE FROM media_assets WHERE id = '<asset_id>';
DELETE FROM audit_logs WHERE id = '<audit_id>';          -- or DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '90 days';
DELETE FROM notification_logs WHERE id = '<notif_id>';
DELETE FROM otp_challenges WHERE expires_at < NOW();

-- JSON Content Sections stored in site_sections (projects, vacancies, news, hero_slides, services, etc.):
-- Best managed via Soft Delete -> Trash -> Delete Permanently in the Admin UI,
-- or filter a single item inside PostgreSQL jsonb without dropping the section row:
UPDATE site_sections
SET payload = (
  SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
  FROM jsonb_array_elements(payload) elem
  WHERE elem->>'id' <> '<record_id>'
)
WHERE section_key = 'deliveredProjects'; -- or 'vacancies', 'news', 'coreServices', 'partners', 'management', etc.`}</pre>
                </div>
              )}
            </div>
          )}

          {/* ==================== SYSTEM SETTINGS & CONFIGURATION STUDIO ==================== */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              {/* Header Strip matching reference layout */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-extrabold portal-page-title tracking-tight">
                      System Settings & Configuration Studio
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0C4D69]/10 text-[#0C4D69] border border-[#0C4D69]/20">
                      Enterprise Config
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Click any configuration module card below to open and manage company profile, theme & dark mode borders, OTP security policies, and account password.
                  </p>
                </div>

                {canManageTheme && hasPermission("theme", "edit") && settingsSection !== "password" && (
                  <button
                    type="button"
                    onClick={() => saveThemeSettings()}
                    className="px-5 py-2.5 rounded-xl portal-action-btn text-xs font-bold inline-flex items-center gap-2 cursor-pointer shrink-0 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save All Settings</span>
                  </button>
                )}
              </div>

              {/* Module Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {canManageTheme && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSettingsSection("company")}
                      className={`portal-card rounded-2xl p-4 text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                        settingsSection === "company"
                          ? "ring-2 ring-[#0C4D69] shadow-md"
                          : "hover:shadow-sm opacity-90 hover:opacity-100"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          settingsSection === "company"
                            ? "portal-action-btn"
                            : "bg-[#0C4D69]/10 text-[#0C4D69]"
                        }`}
                      >
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold portal-page-title">Company & Project Categories</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Company display profile, support contact &amp; delivered project categories
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsSection("theme")}
                      className={`portal-card rounded-2xl p-4 text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                        settingsSection === "theme"
                          ? "ring-2 ring-[#0C4D69] shadow-md"
                          : "hover:shadow-sm opacity-90 hover:opacity-100"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          settingsSection === "theme"
                            ? "portal-action-btn"
                            : "bg-[#0C4D69]/10 text-[#0C4D69]"
                        }`}
                      >
                        <Palette className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold portal-page-title">Theme & Appearance</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Brand colors, dark border (#FAEA07) & card surfaces
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsSection("security")}
                      className={`portal-card rounded-2xl p-4 text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                        settingsSection === "security"
                          ? "ring-2 ring-[#0C4D69] shadow-md"
                          : "hover:shadow-sm opacity-90 hover:opacity-100"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          settingsSection === "security"
                            ? "portal-action-btn"
                            : "bg-[#0C4D69]/10 text-[#0C4D69]"
                        }`}
                      >
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold portal-page-title">Security & OTP Policy</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Global OTP enforcement & expiration window
                        </div>
                      </div>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setSettingsSection("password")}
                  className={`portal-card rounded-2xl p-4 text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                    settingsSection === "password"
                      ? "ring-2 ring-[#0C4D69] shadow-md"
                      : "hover:shadow-sm opacity-90 hover:opacity-100"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      settingsSection === "password"
                        ? "portal-action-btn"
                        : "bg-[#0C4D69]/10 text-[#0C4D69]"
                    }`}
                  >
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold portal-page-title">My Password</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Update account credentials with 5-rule strength guard
                    </div>
                  </div>
                </button>
              </div>

              {/* Active Settings Card */}
              {settingsSection === "theme" && canManageTheme && (
                <div className="portal-card rounded-2xl p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0C4D69]/10 text-[#0C4D69] flex items-center justify-center shrink-0">
                        <Palette className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-extrabold portal-page-title">
                          Enterprise Theme & Color Studio
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Default brand accent: <span className="font-mono font-bold">#0C4D69</span> • Default dark border:{" "}
                          <span className="font-mono font-bold">#FAEA07</span>. Stored in database and applied live across Navigation, Cards, Tables, Buttons, and Modals.
                        </p>
                      </div>
                    </div>

                    {hasPermission("theme", "edit") && (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleResetThemeDefaults}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Default (#FAEA07)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => saveThemeSettings()}
                          className="px-4 py-2 rounded-xl portal-action-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Theme</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Row 1: Interface Mode, Primary Brand Color, Action Button Color */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Interface Mode (Single Toggle)</label>
                      <button
                        type="button"
                        disabled={!hasPermission("theme", "edit")}
                        onClick={() => handleThemeModeToggle(!darkMode)}
                        className={`w-full h-10 px-4 rounded-xl border text-xs font-bold inline-flex items-center justify-between transition-all cursor-pointer disabled:opacity-60 ${
                          darkMode
                            ? "bg-[#0C4D69] text-amber-300 border-[#FAEA07]"
                            : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {darkMode ? <Moon className="w-4 h-4 text-amber-300" /> : <Sun className="w-4 h-4 text-amber-500" />}
                          <span>{darkMode ? "Dark Mode Active" : "Light Mode Active (Default)"}</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">
                          {darkMode ? "Switch to Light" : "Switch to Dark"}
                        </span>
                      </button>
                    </div>

                    {renderColorInput({
                      label: "Primary Brand Color",
                      value: themeForm.primaryColor,
                      placeholder: "#0C4D69",
                      disabled: !hasPermission("theme", "edit"),
                      swatches: PRIMARY_SWATCHES,
                      onChange: (val) => setThemeForm({ ...themeForm, primaryColor: val }),
                    })}

                    {renderColorInput({
                      label: "Action Button Color",
                      value: themeForm.actionButtonColor,
                      placeholder: "#0C4D69",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, actionButtonColor: val }),
                    })}
                  </div>

                  {/* Row 2: Sidebar BG, Sidebar Text, Page Title */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {renderColorInput({
                      label: "Sidebar Background Color",
                      value: themeForm.sidebarBgColor,
                      placeholder: "Default Sidebar BG",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, sidebarBgColor: val }),
                    })}

                    {renderColorInput({
                      label: "Sidebar Text Color",
                      value: themeForm.sidebarTextColor,
                      placeholder: "Default Sidebar Text",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, sidebarTextColor: val }),
                    })}

                    {renderColorInput({
                      label: "Page Title & Breadcrumb Color",
                      value: themeForm.pageTitleColor,
                      placeholder: `Inherit Primary (${themeForm.primaryColor})`,
                      disabled: !hasPermission("theme", "edit"),
                      helper: "Applies to all module headings & topbar breadcrumb across the portal.",
                      onChange: (val) => setThemeForm({ ...themeForm, pageTitleColor: val }),
                    })}
                  </div>

                  {/* Row 3: Card Border Color, Card Display Method, Card Background Color */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {renderColorInput({
                      label: "Card Border Color",
                      value: themeForm.cardBorderColor,
                      placeholder: "Default Border (#E2E8F0)",
                      disabled: !hasPermission("theme", "edit"),
                      swatches: CARD_BORDER_SWATCHES,
                      onChange: (val) => setThemeForm({ ...themeForm, cardBorderColor: val }),
                    })}

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Card Display Method</label>
                      <select
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.cardDisplayMethod}
                        onChange={(e) =>
                          setThemeForm({ ...themeForm, cardDisplayMethod: e.target.value as "1px" | "2px" })
                        }
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20 disabled:opacity-50"
                      >
                        <option value="1px">Subtle Hairline Border (1px Enterprise)</option>
                        <option value="2px">Defined Framing Border (2px Crisp)</option>
                      </select>
                      <p className="text-[11px] text-slate-500">
                        Controls border framing weight across KPI, Settings, and portal cards.
                      </p>
                    </div>

                    {renderColorInput({
                      label: "Card Background Color",
                      value: themeForm.cardBgColor,
                      placeholder: "Default Surface (#FFFFFF)",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, cardBgColor: val }),
                    })}
                  </div>

                  {/* Row 4: Table Border, Table Header Text, Workspace BG / Body Text */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {renderColorInput({
                      label: "Table Border Color",
                      value: themeForm.tableBorderColor,
                      placeholder: "Default Table Border",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, tableBorderColor: val }),
                    })}

                    {renderColorInput({
                      label: "Table Header Text Color",
                      value: themeForm.tableHeaderColor,
                      placeholder: "Default Slate (#475569)",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, tableHeaderColor: val }),
                    })}

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Workspace Background / Body Text
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          disabled={!hasPermission("theme", "edit")}
                          placeholder="BG hex (optional)"
                          value={themeForm.workspaceBgColor}
                          onChange={(e) => setThemeForm({ ...themeForm, workspaceBgColor: e.target.value })}
                          className="h-9 px-3 border border-slate-300 rounded-lg text-xs font-mono disabled:opacity-50"
                        />
                        <input
                          type="text"
                          disabled={!hasPermission("theme", "edit")}
                          placeholder="Text hex"
                          value={themeForm.workspaceTextColor}
                          onChange={(e) => setThemeForm({ ...themeForm, workspaceTextColor: e.target.value })}
                          className="h-9 px-3 border border-slate-300 rounded-lg text-xs font-mono disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 5: Dedicated Dark Mode Border Color (#FAEA07 Default) & Accent */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
                    <div className="md:col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-extrabold text-slate-800">
                          Dark Mode Border Color (Default #FAEA07)
                        </label>
                        {hasPermission("theme", "edit") && (
                          <button
                            type="button"
                            onClick={() => setThemeForm({ ...themeForm, darkBorderColor: "#FAEA07" })}
                            className="text-[11px] font-bold text-[#0C4D69] hover:underline cursor-pointer"
                          >
                            Use #FAEA07
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="color"
                          disabled={!hasPermission("theme", "edit")}
                          value={isValidHexColor(themeForm.darkBorderColor) ? themeForm.darkBorderColor : "#FAEA07"}
                          onChange={(e) =>
                            setThemeForm({ ...themeForm, darkBorderColor: e.target.value.toUpperCase() })
                          }
                          className="h-9 w-12 rounded-lg cursor-pointer border border-slate-300 bg-white p-0.5 shrink-0"
                        />
                        <input
                          type="text"
                          disabled={!hasPermission("theme", "edit")}
                          placeholder="#FAEA07"
                          value={themeForm.darkBorderColor}
                          onChange={(e) => setThemeForm({ ...themeForm, darkBorderColor: e.target.value })}
                          className="flex-1 h-9 px-3 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                        />
                        <div
                          style={{
                            borderColor: isValidHexColor(themeForm.darkBorderColor)
                              ? themeForm.darkBorderColor
                              : "#FAEA07",
                          }}
                          className="hidden sm:flex items-center px-3 h-9 rounded-lg bg-slate-900 text-white border-2 text-[11px] font-mono shrink-0"
                        >
                          Dark Border Preview
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        {DARK_BORDER_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            disabled={!hasPermission("theme", "edit")}
                            onClick={() => setThemeForm({ ...themeForm, darkBorderColor: hex })}
                            title={hex}
                            style={{ backgroundColor: hex }}
                            className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                              themeForm.darkBorderColor.toUpperCase() === hex
                                ? "ring-2 ring-offset-1 ring-[#0C4D69] border-white"
                                : "border-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {renderColorInput({
                      label: "Brand Accent Color",
                      value: themeForm.accentColor,
                      placeholder: "#22D3EE",
                      disabled: !hasPermission("theme", "edit"),
                      onChange: (val) => setThemeForm({ ...themeForm, accentColor: val }),
                    })}
                  </div>
                </div>
              )}

              {settingsSection === "company" && canManageTheme && (
                <div className="portal-card rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                    <div>
                      <h2 className="text-lg font-extrabold portal-page-title">Company & Brand Profile</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Configure header, footer, and contact details stored in the database.
                      </p>
                    </div>
                    {hasPermission("theme", "edit") && (
                      <button
                        type="button"
                        onClick={() => saveThemeSettings()}
                        className="px-4 py-2 rounded-xl portal-action-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Profile</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1">Company Display Name</label>
                      <input
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.companyName}
                        onChange={(e) => setThemeForm({ ...themeForm, companyName: e.target.value })}
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs font-bold disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Header & Portal Tagline</label>
                      <input
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.tagline}
                        onChange={(e) => setThemeForm({ ...themeForm, tagline: e.target.value })}
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs font-bold disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Support Email</label>
                      <input
                        type="email"
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.supportEmail}
                        onChange={(e) => setThemeForm({ ...themeForm, supportEmail: e.target.value })}
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Support Phone</label>
                      <input
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.supportPhone}
                        onChange={(e) => setThemeForm({ ...themeForm, supportPhone: e.target.value })}
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs disabled:opacity-60"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold mb-1">Headquarters Location</label>
                      <input
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.headquarters}
                        onChange={(e) => setThemeForm({ ...themeForm, headquarters: e.target.value })}
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs disabled:opacity-60"
                      />
                    </div>
                  </div>

                  {/* Configurable Delivered Project Categories */}
                  <div className="pt-5 border-t border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold portal-page-title">
                          Delivered Project Categories
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Defaults to 3 categories (Enterprise System, Web Application &amp; Website, Graphics Design). Add more categories here anytime and click Save Profile.
                        </p>
                      </div>
                      {hasPermission("theme", "edit") && (
                        <button
                          type="button"
                          onClick={handleResetDefaultCategories}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset 3 Defaults
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(themeForm.projectCategories && themeForm.projectCategories.length > 0
                        ? themeForm.projectCategories
                        : [...PROJECT_CATEGORIES]
                      ).map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0C4D69]/10 text-[#0C4D69] border border-[#0C4D69]/20 text-xs font-bold"
                        >
                          <span>{cat}</span>
                          {hasPermission("theme", "edit") && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProjectCategory(cat)}
                              className="p-0.5 rounded hover:bg-[#0C4D69]/15 cursor-pointer"
                              aria-label={`Remove category ${cat}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>

                    {hasPermission("theme", "edit") && (
                      <div className="flex flex-col sm:flex-row gap-2 max-w-md">
                        <input
                          type="text"
                          value={newCategoryInput}
                          onChange={(e) => setNewCategoryInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddProjectCategory();
                            }
                          }}
                          placeholder="New project category (e.g. Mobile App, Cloud DevOps)"
                          className="flex-1 h-9 px-3 border border-slate-300 rounded-xl text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddProjectCategory}
                          className="h-9 px-4 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Category
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {settingsSection === "security" && canManageTheme && (
                <div className="portal-card rounded-2xl p-6 space-y-5 max-w-3xl">
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                    <div>
                      <h2 className="text-lg font-extrabold portal-page-title">Security & OTP Policy</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Control global two-factor OTP enforcement and verification code expiration window.
                      </p>
                    </div>
                    {hasPermission("theme", "edit") && (
                      <button
                        type="button"
                        onClick={() => saveThemeSettings()}
                        className="px-4 py-2 rounded-xl portal-action-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Security Policy</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <label className="flex items-center justify-between p-4 rounded-xl border border-slate-200 cursor-pointer">
                      <div>
                        <div className="text-sm font-bold">Enforce Global OTP Policy</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          When enabled, every active user must verify a 6-digit OTP via email & SMS regardless of individual user toggle.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        disabled={!hasPermission("theme", "edit")}
                        checked={themeForm.enforceOtpPolicy}
                        onChange={(e) => setThemeForm({ ...themeForm, enforceOtpPolicy: e.target.checked })}
                        className="w-5 h-5 accent-[#0C4D69] cursor-pointer"
                      />
                    </label>

                    <div className="max-w-xs">
                      <label className="block text-xs font-bold mb-1">OTP Expiration Window (Minutes)</label>
                      <input
                        type="number"
                        min={2}
                        max={60}
                        disabled={!hasPermission("theme", "edit")}
                        value={themeForm.otpExpiryMinutes}
                        onChange={(e) =>
                          setThemeForm({
                            ...themeForm,
                            otpExpiryMinutes: Math.min(60, Math.max(2, Number(e.target.value) || 10)),
                          })
                        }
                        className="w-full h-10 px-3.5 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">Allowed range: 2 to 60 minutes.</p>
                    </div>

                    {/* Live Gmail / SMTP Delivery Diagnostics & Test Tool */}
                    <div className="pt-4 border-t border-slate-200/80 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold portal-page-title">
                            Gmail / SMTP Email Delivery Diagnostics
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Verify live outbound Gmail delivery for new user credentials, password resets, and OTP codes.
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-mono px-2.5 py-1 rounded font-bold ${
                            smtpConfigured
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {smtpConfigured ? "SMTP Ready" : "SMTP_PASS Not Configured"}
                        </span>
                      </div>

                      {smtpDiagnostics && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-[11px] font-mono">
                          <div>Host: {smtpDiagnostics.host}:{smtpDiagnostics.port}</div>
                          <div>User: {smtpDiagnostics.userMasked}</div>
                          <div className="sm:col-span-2 truncate">From: {smtpDiagnostics.from}</div>
                          {!smtpDiagnostics.configured && (
                            <div className="sm:col-span-2 text-amber-700 font-sans font-semibold">
                              Configure SMTP_PASS (Gmail App Password for {smtpDiagnostics.userMasked}) in Environment Secrets to enable real email delivery.
                            </div>
                          )}
                        </div>
                      )}

                      <form onSubmit={handleSendTestEmail} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          required
                          placeholder="Recipient email to test..."
                          value={testEmailTo}
                          onChange={(e) => setTestEmailTo(e.target.value)}
                          className="flex-1 h-9 px-3 border border-slate-300 rounded-xl text-xs"
                        />
                        <button
                          type="submit"
                          disabled={testEmailBusy}
                          className="h-9 px-4 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{testEmailBusy ? "Sending..." : "Send Test Email"}</span>
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {settingsSection === "password" && (
                <form onSubmit={handleUpdateMyPassword} className="portal-card rounded-2xl p-6 space-y-4 max-w-lg">
                  <div>
                    <h2 className="text-lg font-extrabold portal-page-title">Change My Password</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      New password must satisfy all 5 password strength requirements.
                    </p>
                  </div>
                  <input
                    type="password"
                    required
                    placeholder="Current Password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs"
                  />
                  <input
                    type="password"
                    required
                    placeholder="New Strong Password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs"
                  />
                  <PasswordStrengthMeter password={pwForm.newPassword} />
                  <input
                    type="password"
                    required
                    placeholder="Confirm New Password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 portal-action-btn rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ================== CREATE / EDIT MODALS ================== */}

      {/* Hero Slide Modal */}
      <AdminModal
        isOpen={activeModal === "hero_slide"}
        title={editingHeroId !== null ? "Edit Hero Slide" : "Add Hero Slide"}
        subtitle="Manage homepage hero banner headline, background image, and CTA link"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveHeroSlide} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Badge *</label>
              <input
                required
                placeholder="e.g. ENTERPRISE TECHNOLOGY"
                value={heroForm.badge || ""}
                onChange={(e) => setHeroForm({ ...heroForm, badge: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                value={heroForm.sortOrder ?? 1}
                onChange={(e) => setHeroForm({ ...heroForm, sortOrder: Number(e.target.value) || 1 })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">Headline Title *</label>
            <input
              required
              placeholder="Headline shown on homepage hero"
              value={heroForm.title || ""}
              onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">Subtitle *</label>
            <textarea
              required
              rows={3}
              placeholder="Supporting hero description..."
              value={heroForm.subtitle || ""}
              onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <ImageInputField
            label="Hero Background Image (URL or Upload) *"
            required
            value={heroForm.imageUrl || ""}
            onChange={(nextUrl) => setHeroForm({ ...heroForm, imageUrl: nextUrl })}
            placeholder="/assets/image/hero_slide1.jpg"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Primary CTA Label</label>
              <input
                value={heroForm.actionText || ""}
                onChange={(e) => setHeroForm({ ...heroForm, actionText: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Primary CTA Route</label>
              <select
                value={heroForm.actionRoute || "service-web"}
                onChange={(e) => setHeroForm({ ...heroForm, actionRoute: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              >
                <option value="service-web">Web Design & Dev</option>
                <option value="service-website">Website Design</option>
                <option value="service-graphics">Graphics Design</option>
                <option value="service-erp">ERP System</option>
                <option value="about-company">About Company</option>
                <option value="about-founder">Founder & Leadership</option>
                <option value="vacancy">Careers / Vacancy</option>
                <option value="news">Latest News</option>
                <option value="contact">Contact Us</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Secondary CTA Label</label>
              <input
                value={heroForm.secondaryActionText || ""}
                onChange={(e) => setHeroForm({ ...heroForm, secondaryActionText: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingHeroId !== null ? "Update Hero Slide" : "Add Hero Slide"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Core Service Modal */}
      <AdminModal
        isOpen={activeModal === "core_service"}
        title={editingCsId ? "Edit Core Service" : "Add Core Service"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveCoreService} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Title *</label>
              <input
                required
                placeholder="e.g. Web Design & Dev"
                value={csForm.title || ""}
                onChange={(e) => setCsForm({ ...csForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Badge *</label>
              <input
                required
                placeholder="e.g. ARCHITECTURE"
                value={csForm.badge || ""}
                onChange={(e) => setCsForm({ ...csForm, badge: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <ImageInputField
            label="Service Card Image (URL or Upload)"
            value={csForm.imageUrl || ""}
            onChange={(nextUrl) => setCsForm({ ...csForm, imageUrl: nextUrl })}
            placeholder="/assets/image/services_web.jpg"
          />

          <div>
            <label className="block text-[11px] font-bold mb-1">Target Route</label>
            <select
              value={csForm.route || "service-web"}
              onChange={(e) => setCsForm({ ...csForm, route: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            >
              <option value="service-web">Web Design & Development</option>
              <option value="service-website">Website Design & Development</option>
              <option value="service-graphics">Graphics Design</option>
              <option value="service-erp">ERP System</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Short description..."
              value={csForm.description || ""}
              onChange={(e) => setCsForm({ ...csForm, description: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingCsId ? "Update Core Service" : "Add Core Service"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Partner Modal */}
      <AdminModal
        isOpen={activeModal === "partner"}
        title={editingPartnerId ? "Edit Technology Partner" : "Add Technology Partner"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={savePartner} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold mb-1">Partner Name *</label>
            <input
              required
              placeholder="e.g. Microsoft Partner"
              value={partnerForm.name || ""}
              onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Logo Slug *</label>
            <input
              required
              placeholder="microsoft, dell, cisco, huawei, odoo..."
              value={partnerForm.slug || ""}
              onChange={(e) => setPartnerForm({ ...partnerForm, slug: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Website URL (optional)</label>
            <input
              placeholder="https://..."
              value={partnerForm.website || ""}
              onChange={(e) => setPartnerForm({ ...partnerForm, website: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingPartnerId ? "Update Partner" : "Add Partner"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Management Modal */}
      <AdminModal
        isOpen={activeModal === "management"}
        title={editingMgmtId ? "Edit Management Member" : "Add Management Member"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveManagementMember} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Full Name *</label>
              <input
                required
                placeholder="Full Name"
                value={mgmtForm.name || ""}
                onChange={(e) => setMgmtForm({ ...mgmtForm, name: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Role / Position *</label>
              <input
                required
                placeholder="Position Title"
                value={mgmtForm.role || ""}
                onChange={(e) => setMgmtForm({ ...mgmtForm, role: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <ImageInputField
            label="Executive Photo (URL or Upload)"
            value={mgmtForm.imageUrl || ""}
            onChange={(nextUrl) => setMgmtForm({ ...mgmtForm, imageUrl: nextUrl })}
            placeholder="/assets/image/sosina.png"
          />

          <div>
            <label className="block text-[11px] font-bold mb-1">Sort Order</label>
            <input
              type="number"
              value={mgmtForm.sortOrder ?? 1}
              onChange={(e) => setMgmtForm({ ...mgmtForm, sortOrder: Number(e.target.value) })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Executive Bio</label>
            <textarea
              rows={3}
              placeholder="Short leadership bio..."
              value={mgmtForm.bio || ""}
              onChange={(e) => setMgmtForm({ ...mgmtForm, bio: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingMgmtId ? "Update Member" : "Add Member"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Why Choose Modal */}
      <AdminModal
        isOpen={activeModal === "why_choose"}
        title={editingWcId ? "Edit Benefit Card" : "Add Benefit Card"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveWhyChoose} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Title *</label>
              <input
                required
                placeholder="Benefit title"
                value={wcForm.title || ""}
                onChange={(e) => setWcForm({ ...wcForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Icon</label>
              <select
                value={wcForm.iconName || "Lightbulb"}
                onChange={(e) => setWcForm({ ...wcForm, iconName: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              >
                <option value="Lightbulb">Award / Innovation</option>
                <option value="Globe">Shield / Security</option>
                <option value="Cpu">CPU / Performance</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Description..."
              value={wcForm.description || ""}
              onChange={(e) => setWcForm({ ...wcForm, description: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingWcId ? "Update Card" : "Add Card"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Core Value Modal */}
      <AdminModal
        isOpen={activeModal === "core_value"}
        title={editingCvId ? "Edit Core Value" : "Add Core Value"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveCoreValue} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">English Title *</label>
              <input
                required
                placeholder="e.g. Excellence"
                value={cvForm.title || ""}
                onChange={(e) => setCvForm({ ...cvForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Amharic Title</label>
              <input
                placeholder="e.g. ብቃት"
                value={cvForm.amharicTitle || ""}
                onChange={(e) => setCvForm({ ...cvForm, amharicTitle: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Icon</label>
              <select
                value={cvForm.iconName || "Star"}
                onChange={(e) => setCvForm({ ...cvForm, iconName: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              >
                <option value="Star">Star (Excellence)</option>
                <option value="Users">Users (Collaboration)</option>
                <option value="Flame">Flame (Innovation)</option>
                <option value="Scale">Scale (Integrity)</option>
                <option value="Heart">Heart (Customer Focus)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Value description..."
              value={cvForm.description || ""}
              onChange={(e) => setCvForm({ ...cvForm, description: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingCvId ? "Update Core Value" : "Add Core Value"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Service Package Modal */}
      <AdminModal
        isOpen={activeModal === "service"}
        title={editingSrvId ? "Edit Service Package" : "Add Service Package"}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveServiceItem} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Service Title *</label>
              <input
                required
                value={srvForm.title}
                onChange={(e) => setSrvForm({ ...srvForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Category</label>
              <select
                value={srvForm.category}
                onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value as any })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              >
                <option value="web-dev">Web Design & Development</option>
                <option value="website-dev">Website Design & Development</option>
                <option value="graphics">Graphics Design</option>
                <option value="erp-system">ERP System</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Price Estimate</label>
              <input
                value={srvForm.priceEst}
                onChange={(e) => setSrvForm({ ...srvForm, priceEst: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Subcategory</label>
              <input
                value={srvForm.subCategory}
                onChange={(e) => setSrvForm({ ...srvForm, subCategory: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Short Summary *</label>
            <input
              required
              value={srvForm.shortDesc}
              onChange={(e) => setSrvForm({ ...srvForm, shortDesc: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Detailed Description</label>
            <textarea
              rows={2}
              value={srvForm.description}
              onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Features (one per line)</label>
            <textarea
              rows={3}
              value={srvForm.featuresText}
              onChange={(e) => setSrvForm({ ...srvForm, featuresText: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingSrvId ? "Update Service" : "Add Service"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Dedicated Service Page Detail Modal */}
      <AdminModal
        isOpen={activeModal === "service_detail"}
        title={`Edit Service Page (${detailCat})`}
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveServiceDetail} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold mb-1">Page Title *</label>
            <input
              required
              value={detailEdit.title}
              onChange={(e) => setDetailEdit({ ...detailEdit, title: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <ImageInputField
            label="Banner Image (URL or Upload) *"
            required
            value={detailEdit.bannerImage}
            onChange={(nextUrl) => setDetailEdit({ ...detailEdit, bannerImage: nextUrl })}
            placeholder="/assets/image/web_banner.jpg"
          />

          <div>
            <label className="block text-[11px] font-bold mb-1">Executive Intro Text *</label>
            <textarea
              required
              rows={4}
              value={detailEdit.introText}
              onChange={(e) => setDetailEdit({ ...detailEdit, introText: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              Save Service Page
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Delivered Project Modal */}
      <AdminModal
        isOpen={activeModal === "project"}
        title={editingProjectId ? "Edit Delivered Project" : "Post Delivered Project"}
        subtitle="Add company branding, category, Graphics sub-category, deployed URL, and delivery date"
        maxWidth="max-w-2xl"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveDeliveredProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Project Title *</label>
              <input
                required
                placeholder="e.g. Enterprise Financial & Payroll ERP"
                value={projectForm.projectTitle}
                onChange={(e) => setProjectForm({ ...projectForm, projectTitle: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Company / Client Name *</label>
              <input
                required
                placeholder="e.g. Sheger Manufacturing S.C."
                value={projectForm.companyName}
                onChange={(e) => setProjectForm({ ...projectForm, companyName: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Category *</label>
              <select
                value={projectForm.category}
                onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                {Array.from(
                  new Set([
                    ...availableProjectCategories,
                    ...(projectForm.category ? [projectForm.category] : []),
                  ])
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Delivery Date *</label>
              <input
                type="date"
                required
                value={projectForm.deliveryDate}
                onChange={(e) => setProjectForm({ ...projectForm, deliveryDate: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {projectForm.category === "Graphics Design" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#0C4D69]/5 border border-[#0C4D69]/20">
              <div>
                <label className="block text-[11px] font-bold mb-1">Graphics Sub-Category *</label>
                <select
                  value={projectForm.subCategory}
                  onChange={(e) => setProjectForm({ ...projectForm, subCategory: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                >
                  {GRAPHICS_PROJECT_SUBCATEGORIES.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                  <option value="Other">Other (Custom Graphics Type)</option>
                </select>
              </div>
              {projectForm.subCategory === "Other" && (
                <div>
                  <label className="block text-[11px] font-bold mb-1">Specify Graphics Sub-Category *</label>
                  <input
                    required
                    placeholder="e.g. Packaging Design, Social Poster"
                    value={projectForm.customSubCategory}
                    onChange={(e) => setProjectForm({ ...projectForm, customSubCategory: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Deployed Project Link (Optional URL)</label>
              <input
                type="url"
                placeholder="https://client-project.com"
                value={projectForm.deployLink}
                onChange={(e) => setProjectForm({ ...projectForm, deployLink: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Client Industry / Sector</label>
              <input
                placeholder="e.g. Banking & Finance, Hospitality"
                value={projectForm.clientSector}
                onChange={(e) => setProjectForm({ ...projectForm, clientSector: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImageInputField
              label="Company Logo (URL or Upload)"
              value={projectForm.companyLogo}
              onChange={(nextUrl) => setProjectForm({ ...projectForm, companyLogo: nextUrl })}
              placeholder="/assets/image/logo_light.png"
            />
            <ImageInputField
              label="Project Showcase Image (URL or Upload) *"
              required
              value={projectForm.imageUrl}
              onChange={(nextUrl) => setProjectForm({ ...projectForm, imageUrl: nextUrl })}
              placeholder="/assets/image/web_project1.jpg"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">Deliverables / Technologies (comma-separated)</label>
            <input
              placeholder="e.g. Odoo Enterprise, React, PostgreSQL, Vector Branding"
              value={projectForm.technologiesText}
              onChange={(e) => setProjectForm({ ...projectForm, technologiesText: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">Project Overview & Business Impact</label>
            <textarea
              rows={3}
              placeholder="Describe what was designed, built, and delivered for this company..."
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={projectForm.featured}
              onChange={(e) => setProjectForm({ ...projectForm, featured: e.target.checked })}
              className="w-4 h-4 accent-[#0C4D69]"
            />
            <span>Feature in Homepage &ldquo;Successfully Delivered Projects&rdquo; showcase</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingProjectId ? "Update Project" : "Post Project"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Vacancy Modal (with Start Date and End Date) */}
      <AdminModal
        isOpen={activeModal === "vacancy"}
        title={editingVacId ? "Edit Vacancy" : "Post New Vacancy"}
        subtitle="Specify application window with Start Date and End Date"
        maxWidth="max-w-2xl"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveVacancy} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Job Title *</label>
              <input
                required
                placeholder="e.g. Senior React Engineer"
                value={vacForm.title || ""}
                onChange={(e) => setVacForm({ ...vacForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Vacancy Number</label>
              <input
                placeholder="e.g. EN-TE/EXT/0009/2026"
                value={vacForm.vacancyNumber || ""}
                onChange={(e) => setVacForm({ ...vacForm, vacancyNumber: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Vacancy Type</label>
              <select
                value={vacForm.vacancyType || "new"}
                onChange={(e) => setVacForm({ ...vacForm, vacancyType: e.target.value as "new" | "past" })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              >
                <option value="new">New Vacancy (Active)</option>
                <option value="past">Past Vacancy (Archive)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Status</label>
              <input
                placeholder="Open / Closed / Submitted"
                value={vacForm.status || ""}
                onChange={(e) => setVacForm({ ...vacForm, status: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Apply In *</label>
              <select
                value={vacForm.applyIn || "Online"}
                onChange={(e) => setVacForm({ ...vacForm, applyIn: e.target.value as "Online" | "In Person" })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              >
                <option value="Online">Online (CV Upload Application Form)</option>
                <option value="In Person">In Person (Head Office Delivery)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Submission Instructions (Optional)</label>
              <input
                placeholder="e.g. Submit CV online via portal or bring hard copy to HR..."
                value={vacForm.applyInstructions || ""}
                onChange={(e) => setVacForm({ ...vacForm, applyInstructions: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={vacForm.startDate || ""}
                onChange={(e) => setVacForm({ ...vacForm, startDate: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">End Date (Deadline) *</label>
              <input
                type="date"
                required
                min={vacForm.startDate || undefined}
                value={vacForm.endDate || ""}
                onChange={(e) => setVacForm({ ...vacForm, endDate: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Place of Work</label>
              <input
                value={vacForm.placeOfWork || ""}
                onChange={(e) => setVacForm({ ...vacForm, placeOfWork: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Positions</label>
              <input
                placeholder="e.g. 2 positions"
                value={vacForm.positions || ""}
                onChange={(e) => setVacForm({ ...vacForm, positions: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Salary Scale</label>
            <input
              value={vacForm.salary || ""}
              onChange={(e) => setVacForm({ ...vacForm, salary: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Education Requirements</label>
            <textarea
              rows={2}
              value={vacForm.education || ""}
              onChange={(e) => setVacForm({ ...vacForm, education: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Required Experience</label>
            <input
              value={vacForm.experience || ""}
              onChange={(e) => setVacForm({ ...vacForm, experience: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Roles & Responsibilities</label>
            <textarea
              rows={2}
              value={vacForm.rolesAndResp || ""}
              onChange={(e) => setVacForm({ ...vacForm, rolesAndResp: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingVacId ? "Update Vacancy" : "Publish Vacancy"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* News Modal */}
      <AdminModal
        isOpen={activeModal === "news"}
        title={editingNewsId ? "Edit News Article" : "Post News to Website"}
        maxWidth="max-w-2xl"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={saveNewsPost} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">News Headline *</label>
              <input
                required
                value={newsForm.title}
                onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Category</label>
              <input
                placeholder="Enterprise, Partnership, Tech..."
                value={newsForm.category}
                onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <ImageInputField
            label="Cover Image (URL or Upload)"
            value={newsForm.imageUrl}
            onChange={(nextUrl) => setNewsForm({ ...newsForm, imageUrl: nextUrl })}
            placeholder="/assets/image/web_banner.jpg"
          />

          <div>
            <label className="block text-[11px] font-bold mb-1">Short Summary *</label>
            <input
              required
              value={newsForm.summary}
              onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">Full Article Body</label>
            <textarea
              rows={4}
              value={newsForm.content}
              onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={newsForm.published}
              onChange={(e) => setNewsForm({ ...newsForm, published: e.target.checked })}
              className="accent-[#0C4D69]"
            />
            <span>Publish immediately on website</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingNewsId ? "Update News" : "Post News"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Create / Edit User Modal */}
      <AdminModal
        isOpen={activeModal === "user"}
        title={editingUserId ? "Edit User Account" : "Create New User"}
        subtitle={
          editingUserId
            ? "Update role assignment, contact info, or OTP enforcement."
            : "Generates a 7-character mixed temp password (or optional manual password) and sends Username, Password & Login Link via Email & SMS."
        }
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSaveUser} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Full Name *</label>
              <input
                required
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Username *</label>
              <input
                required
                disabled={Boolean(editingUserId)}
                placeholder="e.g. abel_staff"
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Ethiopian Phone *</label>
              <input
                required
                placeholder="+2519... or 09..."
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Assigned Role</label>
              <select
                value={userForm.roleId}
                onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              >
                {adminRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="w-full flex items-center justify-between px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
                <span>Login OTP (On / Off)</span>
                <input
                  type="checkbox"
                  checked={userForm.otpEnabled}
                  onChange={(e) => setUserForm({ ...userForm, otpEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0C4D69]"
                />
              </label>
            </div>
          </div>

          {!editingUserId && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#0C4D69]">
                Initial Password Mode
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-bold ${
                  userForm.passwordMode === "auto"
                    ? "bg-white border-[#0C4D69] text-[#0C4D69]"
                    : "border-slate-200 text-slate-600"
                }`}>
                  <input
                    type="radio"
                    name="createPasswordMode"
                    checked={userForm.passwordMode === "auto"}
                    onChange={() => setUserForm({ ...userForm, passwordMode: "auto" })}
                    className="accent-[#0C4D69]"
                  />
                  <span>Auto 7-Char Temp Password</span>
                </label>
                <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-bold ${
                  userForm.passwordMode === "manual"
                    ? "bg-white border-[#0C4D69] text-[#0C4D69]"
                    : "border-slate-200 text-slate-600"
                }`}>
                  <input
                    type="radio"
                    name="createPasswordMode"
                    checked={userForm.passwordMode === "manual"}
                    onChange={() => setUserForm({ ...userForm, passwordMode: "manual" })}
                    className="accent-[#0C4D69]"
                  />
                  <span>Optional Manual Password</span>
                </label>
              </div>

              {userForm.passwordMode === "manual" && (
                <div className="space-y-2">
                  <input
                    type="password"
                    required
                    placeholder="Enter strong manual password (8+ chars)..."
                    value={userForm.manualPassword}
                    onChange={(e) => setUserForm({ ...userForm, manualPassword: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                  />
                  <PasswordStrengthMeter password={userForm.manualPassword} />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={userForm.mustChangePassword}
                  onChange={(e) => setUserForm({ ...userForm, mustChangePassword: e.target.checked })}
                  className="w-4 h-4 accent-[#0C4D69]"
                />
                <span>Force user to change password on first login</span>
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Send className="w-3.5 h-3.5" />
              {editingUserId ? "Save Changes" : "Create User & Send Credentials"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Create / Edit Role Modal with Granular View / Create / Edit / Delete Matrix */}
      <AdminModal
        isOpen={activeModal === "role"}
        title={editingRoleId ? "Edit Role & CRUD Permissions" : "Create Role & CRUD Permissions"}
        subtitle="Select exact View, Create, Edit, and Delete rights for every section"
        maxWidth="max-w-3xl"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSaveRole} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1">Role Name *</label>
              <input
                required
                placeholder="e.g. Regional Editor"
                value={roleForm.name}
                onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Role Description</label>
              <input
                placeholder="Short summary of responsibilities"
                value={roleForm.description}
                onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-black uppercase tracking-wider">Permission Matrix</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setRoleForm({
                    ...roleForm,
                    permissions: ALL_MODULES.flatMap((m) => ALL_ACTIONS.map((a) => `${m}:${a}`)),
                  })
                }
                className="px-2.5 py-1 border border-slate-300 rounded-lg text-[11px] font-bold cursor-pointer hover:bg-slate-50"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setRoleForm({ ...roleForm, permissions: [] })}
                className="px-2.5 py-1 border border-slate-300 rounded-lg text-[11px] font-bold cursor-pointer hover:bg-slate-50"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden portal-table">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="py-2.5 px-3 font-black">Module / Section</th>
                  <th className="py-2.5 px-2 text-center font-black">View</th>
                  <th className="py-2.5 px-2 text-center font-black">Create</th>
                  <th className="py-2.5 px-2 text-center font-black">Edit</th>
                  <th className="py-2.5 px-2 text-center font-black">Delete</th>
                  <th className="py-2.5 px-2 text-center font-black">All</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ALL_MODULES.map((mod) => {
                  const modAllChecked = ALL_ACTIONS.every((a) => roleForm.permissions.includes(`${mod}:${a}`));
                  return (
                    <tr key={mod} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold">{PERMISSION_LABELS[mod]}</td>
                      {ALL_ACTIONS.map((act) => {
                        const checked = roleForm.permissions.includes(`${mod}:${act}`);
                        return (
                          <td key={act} className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRolePermission(mod, act)}
                              aria-label={`${PERMISSION_LABELS[mod]} ${act}`}
                              className="w-4 h-4 accent-[#0C4D69] cursor-pointer"
                            />
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={modAllChecked}
                          onChange={() => toggleModuleAllActions(mod)}
                          aria-label={`${PERMISSION_LABELS[mod]} all`}
                          className="w-4 h-4 accent-[#0C4D69] cursor-pointer"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 portal-action-btn rounded-xl text-xs font-bold cursor-pointer">
              {editingRoleId ? "Update Role" : "Create Role"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* ================== AUDIT LOG METADATA INSPECTION MODAL ================== */}
      {selectedAuditLog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl portal-card rounded-2xl shadow-2xl overflow-hidden text-slate-900 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 portal-action-btn flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-base">Audit Event Inspection</h3>
                <p className="text-[11px] text-white/80 font-mono">
                  {selectedAuditLog.metadata?.eventId || selectedAuditLog.id} • {selectedAuditLog.eventType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAuditLog(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close audit modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Timestamp (UTC)</div>
                  <div className="font-mono font-bold mt-0.5">{selectedAuditLog.timestamp}</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Result & Severity</div>
                  <div className="font-bold mt-0.5 uppercase">
                    {selectedAuditLog.result} • {selectedAuditLog.metadata?.severity || "info"}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Actor</div>
                  <div className="font-bold mt-0.5">
                    {selectedAuditLog.actor?.fullName || selectedAuditLog.actor?.username} (@{selectedAuditLog.actor?.username})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Role: {selectedAuditLog.actor?.roleName || selectedAuditLog.actor?.type}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Target Resource</div>
                  <div className="font-bold mt-0.5">{selectedAuditLog.target?.resourceType}</div>
                  <div className="text-[11px] text-slate-600 break-all">
                    {selectedAuditLog.target?.label || selectedAuditLog.target?.resourceId || "-"}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-500">Action Summary</div>
                <div className="font-bold">{selectedAuditLog.action}</div>
                {selectedAuditLog.metadata?.reason && (
                  <div className="text-red-600 font-semibold">Reason: {selectedAuditLog.metadata.reason}</div>
                )}
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-500">Source Network & Device</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11px]">
                  <div>IP: {selectedAuditLog.source?.ip}</div>
                  <div>Device: {selectedAuditLog.source?.device}</div>
                  <div>Host: {selectedAuditLog.source?.host || "-"}</div>
                  <div>App: {selectedAuditLog.source?.application || "En-Tech S.C"}</div>
                </div>
                {selectedAuditLog.source?.userAgent && (
                  <div className="text-[10px] font-mono text-slate-500 break-all pt-1">
                    UA: {selectedAuditLog.source.userAgent}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-500">Metadata & Related Objects</div>
                <div className="font-mono text-[11px]">Request ID: {selectedAuditLog.metadata?.requestId || "-"}</div>
                {selectedAuditLog.metadata?.relatedObjects && (
                  <pre className="mt-1.5 p-2.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] overflow-x-auto">
                    {JSON.stringify(selectedAuditLog.metadata.relatedObjects, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================== ADMIN RESET USER PASSWORD MODAL (AUTO OR OPTIONAL MANUAL) ================== */}
      {resetPwTarget && (
        <div className="fixed inset-0 z-[72] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-md portal-card rounded-2xl shadow-2xl overflow-hidden text-slate-900">
            <div className="px-5 py-4 portal-action-btn flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 shrink-0" />
                <div>
                  <h3 className="font-black text-base">Reset User Password</h3>
                  <p className="text-[11px] text-white/85">
                    @{resetPwTarget.username} • {resetPwTarget.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetPwTarget(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitResetPassword} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-bold ${
                  resetPwForm.resetMode === "auto"
                    ? "bg-[#0C4D69]/5 border-[#0C4D69] text-[#0C4D69]"
                    : "border-slate-200 text-slate-600"
                }`}>
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetPwForm.resetMode === "auto"}
                    onChange={() => setResetPwForm({ ...resetPwForm, resetMode: "auto" })}
                    className="accent-[#0C4D69]"
                  />
                  <span>Auto 7-Char Temp</span>
                </label>
                <label className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-bold ${
                  resetPwForm.resetMode === "manual"
                    ? "bg-[#0C4D69]/5 border-[#0C4D69] text-[#0C4D69]"
                    : "border-slate-200 text-slate-600"
                }`}>
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetPwForm.resetMode === "manual"}
                    onChange={() => setResetPwForm({ ...resetPwForm, resetMode: "manual" })}
                    className="accent-[#0C4D69]"
                  />
                  <span>Manual Password</span>
                </label>
              </div>

              {resetPwForm.resetMode === "manual" && (
                <div className="space-y-2.5">
                  <input
                    type="password"
                    required
                    placeholder="Enter new strong manual password..."
                    value={resetPwForm.manualPassword}
                    onChange={(e) => setResetPwForm({ ...resetPwForm, manualPassword: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                  <PasswordStrengthMeter password={resetPwForm.manualPassword} />
                  <input
                    type="password"
                    required
                    placeholder="Confirm new manual password..."
                    value={resetPwForm.confirmPassword}
                    onChange={(e) => setResetPwForm({ ...resetPwForm, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              )}

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetPwForm.mustChangePassword}
                    onChange={(e) => setResetPwForm({ ...resetPwForm, mustChangePassword: e.target.checked })}
                    className="w-4 h-4 accent-[#0C4D69]"
                  />
                  <span>Force user to change password on next login</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetPwForm.sendNotifications}
                    onChange={(e) => setResetPwForm({ ...resetPwForm, sendNotifications: e.target.checked })}
                    className="w-4 h-4 accent-[#0C4D69]"
                  />
                  <span>Email &amp; SMS Username, Password &amp; Portal Login Link</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={resetPwBusy}
                  onClick={() => setResetPwTarget(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetPwBusy}
                  className="px-5 py-2 portal-action-btn rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{resetPwBusy ? "Resetting..." : "Apply Reset"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================== CREDENTIAL NOTICE MODAL (USERNAME, PASSWORD & PORTAL LOGIN LINK) ================== */}
      {tempCredNotice && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-md portal-card rounded-2xl shadow-2xl overflow-hidden text-slate-900">
            <div className={`px-5 py-4 text-white flex items-center gap-2.5 ${
              tempCredNotice.emailSent || tempCredNotice.smsSent ? "bg-[#0C4D69]" : "bg-amber-600"
            }`}>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <h3 className="font-black text-base">{tempCredNotice.context}</h3>
                <p className="text-[11px] text-white/90">
                  Email: {tempCredNotice.emailSent ? "Sent" : "Pending/Check Config"} • SMS: {tempCredNotice.smsSent ? "Sent" : "Logged/Pending"}
                </p>
              </div>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-700 leading-relaxed">
                User login details for <span className="font-bold">{tempCredNotice.email}</span>:
              </p>
              {tempCredNotice.emailError && !tempCredNotice.emailSent && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold">
                  Delivery Note: {tempCredNotice.emailError}
                </div>
              )}

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Username</div>
                  <div className="font-mono text-sm font-black text-[#0C4D69] truncate">
                    {tempCredNotice.username}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(tempCredNotice.username);
                    showToast("ok", "Username copied.");
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Password</div>
                  <div className="font-mono text-base font-black tracking-wider text-[#0C4D69] break-all">
                    {tempCredNotice.tempPassword}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(tempCredNotice.tempPassword);
                    showToast("ok", "Password copied to clipboard.");
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Portal Login Link</div>
                  <div className="font-mono text-[11px] font-bold text-[#0C4D69] break-all">
                    {tempCredNotice.loginUrl || `${window.location.origin}/?view=login`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const link = tempCredNotice.loginUrl || `${window.location.origin}/?view=login`;
                    navigator.clipboard?.writeText(link);
                    showToast("ok", "Login link copied.");
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setTempCredNotice(null)}
                  className="px-5 py-2 portal-action-btn rounded-xl font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================== CONFIRMATION MODAL ================== */}
      {confirmState && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-md portal-card rounded-2xl shadow-2xl overflow-hidden text-slate-900">
            <div
              className={`px-5 py-4 flex items-center gap-2.5 text-white ${
                confirmState.tone === "danger" ? "bg-red-600" : "portal-action-btn"
              }`}
            >
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-black text-base">{confirmState.title}</h3>
            </div>
            <div className="p-5 space-y-5">
              <p className="text-xs leading-relaxed font-semibold text-slate-700">{confirmState.message}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={() => setConfirmState(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={handleConfirmExecute}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-60 ${
                    confirmState.tone === "danger" ? "bg-red-600 hover:bg-red-700" : "portal-action-btn"
                  }`}
                >
                  {confirmBusy ? "Processing..." : confirmState.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================== FLOATING TOAST NOTIFICATION ("TOES MODAL") ================== */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[100] max-w-sm w-full sm:w-auto px-4 py-3.5 rounded-2xl shadow-2xl border-2 flex items-center gap-3 text-xs font-bold transition-all ${
            toast.type === "ok"
              ? "bg-emerald-950 text-white border-emerald-400"
              : "bg-red-950 text-white border-red-400"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Dismiss toast"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
