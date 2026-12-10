<<<<<<< HEAD
export type PermissionModule =
  | "hero_section"
  | "core_services"
  | "partners"
  | "management"
  | "why_choose"
  | "core_values"
  | "services"
  | "projects"
  | "vacancy"
  | "theme"
  | "news"
  | "subscribers"
  | "orders"
  | "users_roles";

export type PermissionAction = "view" | "create" | "edit" | "delete";

export type PermissionKey = `${PermissionModule}:${PermissionAction}`;

=======
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
export interface ServiceDetail {
  id: string;
  title: string;
  shortDesc?: string;
  description?: string;
  category?: "web-dev" | "website-dev" | "graphics" | "erp-system";
  subCategory?: string;
  iconName?: string;
  features?: string[];
  priceEst?: string;
<<<<<<< HEAD
  deletedAt?: string | null;
}

export interface CoreServiceCard {
  id: string;
  badge: string;
  title: string;
  description: string;
  imageUrl: string;
  route: string;
  orderServiceId: string;
  orderServiceTitle: string;
  sortOrder: number;
  deletedAt?: string | null;
}

export interface BenefitItem {
  id: number | string;
  title: string;
  description: string;
  iconName: string;
  sortOrder?: number;
  deletedAt?: string | null;
}

export interface CoreValueItem {
  id: string;
  title: string;
  amharicTitle: string;
  description: string;
  iconName: string;
  sortOrder: number;
  deletedAt?: string | null;
}

export interface TeamMember {
  id: number | string;
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
  sortOrder?: number;
  deletedAt?: string | null;
=======
}

export interface BenefitItem {
  id: number;
  title: string;
  description: string;
  iconName: string;
}

export interface TeamMember {
  id: number;
  name: string;
  role: string;
  bio?: string;
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
}

export interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  iconName: string;
}

export interface PartnerItem {
<<<<<<< HEAD
  id?: string;
  name: string;
  slug: string;
  website?: string;
  deletedAt?: string | null;
=======
  name: string;
  slug: string;
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
}

export interface HeroSlide {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  actionText: string;
  secondaryActionText: string;
<<<<<<< HEAD
  actionRoute?: string;
  imageUrl?: string;
  sortOrder?: number;
  deletedAt?: string | null;
}

export interface DetailedServiceData {
  category?: string;
  title: string;
  bannerImage: string;
  introText: string;
  approachTitle: string;
  approachSteps: Array<{ title: string; desc: string }>;
  actionTitle: string;
  actionBlocks: Array<{
    image: string;
    captionTitle: string;
    captionDesc: string;
    title: string;
    desc: string;
  }>;
  deliveredProjects?: Array<{
    id: string;
    companyName: string;
    projectName: string;
    label: string;
    imageUrl: string;
    link?: string;
  }>;
}

export const PROJECT_CATEGORIES = [
  "Enterprise System",
  "Web Application & Website",
  "Graphics Design",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const GRAPHICS_PROJECT_SUBCATEGORIES = [
  "Logo Design",
  "YouTube Thumbnail",
  "Banner Design",
  "Menu Design",
] as const;

export interface DeliveredProjectItem {
  id: string;
  projectTitle: string;
  companyName: string;
  companyLogo: string;
  imageUrl: string;
  category: string;
  subCategory?: string;
  deployLink?: string;
  deliveryDate: string;
  description: string;
  clientSector?: string;
  technologies?: string[];
  featured?: boolean;
  sortOrder?: number;
  createdAt?: string;
  deletedAt?: string | null;
}

export interface VacancyItem {
  id: string;
  title: string;
  vacancyNumber: string;
  postedDate: string;
  vacancyType?: "new" | "past";
  status: string;
  education: string;
  experience: string;
  placeOfWork: string;
  salary: string;
  positions: string;
  appliedDate: string;
  applicationId: string;
  startDate: string;
  endDate: string;
  rolesAndResp: string;
  jobPurpose: string;
  applyIn?: "Online" | "In Person";
  applyInstructions?: string;
  deletedAt?: string | null;
}

export interface VacancyApplicationItem {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  vacancyNumber: string;
  fullName: string;
  email: string;
  phone: string;
  cvAssetId: string;
  cvFilename: string;
  cvMimeType: string;
  cvSizeBytes: number;
  agreedTerms: boolean;
  status: "pending" | "shortlisted" | "interview" | "rejected";
  createdAt: string;
  deletedAt?: string | null;
}

export interface NewsPost {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  imageUrl: string;
  authorName: string;
  published: boolean;
  publishedAt: string;
  deletedAt?: string | null;
}

export interface ThemeSettings {
  defaultMode: "light" | "dark";
  primaryColor: string;
  actionButtonColor: string;
  accentColor: string;
  sidebarBgColor: string;
  sidebarTextColor: string;
  pageTitleColor: string;
  cardBorderColor: string;
  darkBorderColor: string;
  cardDisplayMethod: "1px" | "2px";
  cardBgColor: string;
  tableBorderColor: string;
  tableHeaderColor: string;
  workspaceBgColor: string;
  workspaceTextColor: string;
  companyName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  headquarters: string;
  enforceOtpPolicy: boolean;
  otpExpiryMinutes: number;
  projectCategories?: string[];
}

export interface AuthUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  roleId: string;
  roleName: string;
  roleSlug: string;
  permissions: string[];
  otpEnabled: boolean;
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
  deletedAt?: string | null;
}

export interface RoleItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
  deletedAt?: string | null;
}

export interface AuditLogItem {
  id: string;
  eventType: string;
  timestamp: string;
  actor: {
    userId?: string;
    username: string;
    fullName?: string;
    roleName?: string;
    type: "user" | "admin" | "public" | "system";
  };
  action: string;
  target: {
    resourceType: string;
    resourceId?: string;
    label?: string;
  };
  source: {
    ip: string;
    device: string;
    host: string;
    origin?: string;
    userAgent?: string;
  };
  result: "success" | "failed";
  metadata: {
    eventId: string;
    severity: "info" | "warning" | "critical";
    requestId: string;
    reason?: string;
    relatedObjects?: Record<string, unknown>;
  };
}

export interface SmtpDiagnostics {
  configured: boolean;
  host: string;
  port: number;
  userMasked: string;
  from: string;
  hasPassword: boolean;
}

=======
}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
