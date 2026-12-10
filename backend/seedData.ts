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

export const ALL_PERMISSION_MODULES: PermissionModule[] = [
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

export const ALL_PERMISSION_ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete"];

export const ALL_PERMISSIONS: PermissionKey[] = ALL_PERMISSION_MODULES.flatMap((mod) =>
  ALL_PERMISSION_ACTIONS.map((act) => `${mod}:${act}` as PermissionKey)
);

export function expandModules(modules: PermissionModule[], actions: PermissionAction[] = ALL_PERMISSION_ACTIONS): PermissionKey[] {
  return modules.flatMap((m) => actions.map((a) => `${m}:${a}` as PermissionKey));
}

export function normalizePermissions(raw: unknown): PermissionKey[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<string>(ALL_PERMISSIONS);
  const result = new Set<PermissionKey>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    if (validSet.has(item)) {
      result.add(item as PermissionKey);
    } else if (ALL_PERMISSION_MODULES.includes(item as PermissionModule)) {
      for (const act of ALL_PERMISSION_ACTIONS) {
        result.add(`${item as PermissionModule}:${act}` as PermissionKey);
      }
    }
  }
  return Array.from(result);
}

export interface RoleRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  permissions: PermissionKey[];
  isSystem: boolean;
  createdAt: string;
  deletedAt?: string | null;
}

export interface UserRecord {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  passwordHash: string;
  roleId: string;
  otpEnabled: boolean;
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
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

export interface PartnerRecord {
  id: string;
  name: string;
  slug: string;
  website?: string;
  deletedAt?: string | null;
}

export interface ManagementMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
  isFounder?: boolean;
  portfolioUrl?: string;
  sortOrder: number;
  deletedAt?: string | null;
}

export interface BenefitRecord {
  id: string;
  title: string;
  description: string;
  iconName: string;
  sortOrder: number;
  deletedAt?: string | null;
}

export interface CoreValueRecord {
  id: string;
  title: string;
  amharicTitle: string;
  description: string;
  iconName: string;
  sortOrder: number;
  deletedAt?: string | null;
}

export interface ServiceCatalogItem {
  id: string;
  title: string;
  shortDesc: string;
  description: string;
  category: "web-dev" | "website-dev" | "graphics" | "erp-system";
  subCategory?: string;
  features: string[];
  priceEst: string;
  deletedAt?: string | null;
}

export interface DetailedServiceSection {
  category: "web-dev" | "website-dev" | "graphics" | "erp-system";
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
  deliveredProjects: Array<{
    id: string;
    companyName: string;
    projectName: string;
    label: string;
    imageUrl: string;
    link?: string;
  }>;
}

export interface VacancyRecord {
  id: string;
  title: string;
  vacancyNumber: string;
  postedDate: string;
  vacancyType: "new" | "past";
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
  applyIn: "Online" | "In Person";
  applyInstructions?: string;
  deletedAt?: string | null;
}

export interface VacancyApplicationRecord {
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

export interface NewsPostRecord {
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

export interface ThemeSettingsRecord {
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
  projectCategories: string[];
}

export interface SubscriberRecord {
  id: string;
  email: string;
  subscribedAt: string;
  deletedAt?: string | null;
}

export interface OrderRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  serviceId: string;
  serviceTitle: string;
  details: string;
  preferredContact: string;
  status: "pending" | "in_progress" | "completed";
  createdAt: string;
  deletedAt?: string | null;
}

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: "new" | "reviewed" | "resolved";
  createdAt: string;
  deletedAt?: string | null;
}

export interface HeroSlideRecord {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  actionText: string;
  secondaryActionText: string;
  actionRoute?: string;
  imageUrl?: string;
  sortOrder?: number;
  deletedAt?: string | null;
}

export interface AuditLogRecord {
  id: string;
  eventType: string;
  timestamp: string;
  actor: {
    userId?: string;
    username: string;
    fullName: string;
    roleName: string;
    type: "user" | "visitor" | "system";
  };
  action: string;
  target: {
    resourceType: string;
    resourceId?: string;
    label: string;
  };
  source: {
    ip: string;
    device: string;
    host: string;
    origin: string;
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

export interface StatRecord {
  id: string;
  label: string;
  value: number;
  suffix: string;
  iconName: string;
}

export const PROJECT_CATEGORIES = [
  "Enterprise System",
  "Web Application & Website",
  "Graphics Design",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export function normalizeLegacyProjectCategory(cat: string): string {
  const trimmed = (cat || "").trim();
  const lower = trimmed.toLowerCase();
  if (
    lower === "erp system" ||
    lower === "system design & development" ||
    lower === "enterprise system"
  ) {
    return "Enterprise System";
  }
  if (
    lower === "software development" ||
    lower === "web application design & development" ||
    lower === "website design & development" ||
    lower === "web application & website"
  ) {
    return "Web Application & Website";
  }
  if (lower === "graphics design") {
    return "Graphics Design";
  }
  return trimmed || "Enterprise System";
}

export const GRAPHICS_PROJECT_SUBCATEGORIES = [
  "Logo Design",
  "YouTube Thumbnail",
  "Banner Design",
  "Menu Design",
] as const;

export interface DeliveredProjectRecord {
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
  sortOrder: number;
  createdAt: string;
  deletedAt?: string | null;
}

export function createInitialSeed() {
  const now = new Date().toISOString();

  const roles: RoleRecord[] = [
    {
      id: "role_super_admin",
      name: "Super Admin",
      slug: "super_admin",
      description: "Full administrative access across all modules, users, roles, OTP toggles, and theme.",
      permissions: [...ALL_PERMISSIONS],
      isSystem: true,
      createdAt: now,
    },
    {
      id: "role_content_manager",
      name: "Content Manager",
      slug: "content_manager",
      description: "Manages website sections, services, delivered projects, partners, leadership, core values, news, and theme.",
      permissions: expandModules([
        "hero_section",
        "core_services",
        "partners",
        "management",
        "why_choose",
        "core_values",
        "services",
        "projects",
        "theme",
        "news",
      ]),
      isSystem: true,
      createdAt: now,
    },
    {
      id: "role_hr_manager",
      name: "HR & Vacancy Manager",
      slug: "hr_manager",
      description: "Publishes and manages vacancies, announcements, and recruitment pipelines.",
      permissions: expandModules(["vacancy", "news"]),
      isSystem: true,
      createdAt: now,
    },
    {
      id: "role_editor",
      name: "News & Service Editor",
      slug: "editor",
      description: "Views sections, posts news articles, updates service offerings, delivered projects, and reviews subscribers.",
      permissions: [
        ...expandModules(["news", "services", "core_services", "projects"], ["view", "create", "edit"]),
        "subscribers:view",
      ],
      isSystem: false,
      createdAt: now,
    },
  ];

  const coreServices: CoreServiceCard[] = [
    {
      id: "cs_web",
      badge: "ARCHITECTURE",
      title: "Web Design & Dev",
      description: "Custom modular programming, lightning-fast React SPAs, interactive user portals, and optimized databases.",
      imageUrl: "/assets/image/services_web.jpg",
      route: "service-web",
      orderServiceId: "web-dev",
      orderServiceTitle: "Web Design & Development",
      sortOrder: 1,
    },
    {
      id: "cs_website",
      badge: "BRANDING",
      title: "Website Design & Dev",
      description: "Stunning corporate showcases, multi-platform landing pages, validated lead-capture forms, and Google maps.",
      imageUrl: "/assets/image/services_website.jpg",
      route: "service-website",
      orderServiceId: "website-dev",
      orderServiceTitle: "Website Design & Development",
      sortOrder: 2,
    },
    {
      id: "cs_graphics",
      badge: "CREATIVE",
      title: "Graphics Design",
      description: "Corporate logo vector designs, digital banner configurations, high-impact YouTube thumbnails, and brand handbooks.",
      imageUrl: "/assets/image/services_graphics.jpg",
      route: "service-graphics",
      orderServiceId: "graphics",
      orderServiceTitle: "Graphics Design Services",
      sortOrder: 3,
    },
    {
      id: "cs_erp",
      badge: "ENTERPRISE",
      title: "ERP System Consulting",
      description: "Strategy meetings, data migration, module configurations, systems integrations, and staff workshops.",
      imageUrl: "/assets/image/services_erp.jpg",
      route: "service-erp",
      orderServiceId: "erp-system",
      orderServiceTitle: "ERP System Consulting",
      sortOrder: 4,
    },
  ];

  const partners: PartnerRecord[] = [
    { id: "p_microsoft", name: "Microsoft Partner", slug: "microsoft" },
    { id: "p_dell", name: "Dell Solutions", slug: "dell" },
    { id: "p_cisco", name: "Cisco Alliance", slug: "cisco" },
    { id: "p_motorola", name: "Motorola Systems", slug: "motorola" },
    { id: "p_huawei", name: "Huawei Enterprise", slug: "huawei" },
    { id: "p_checkpoint", name: "Check Point Secure", slug: "checkpoint" },
    { id: "p_odoo", name: "Odoo Enterprise", slug: "odoo" },
  ];

  const management: ManagementMember[] = [
    {
      id: "1",
      name: "Sosina G. Egziabher",
      role: "Business Analyst & Opeation Manager",
      bio: "Sosina has over 8 years of operational excellence in managing technology-driven services. She coordinates our delivery and support teams with stellar efficiency.",
      imageUrl: "/assets/image/sosina.png",
      sortOrder: 1,
    },
    {
      id: "2",
      name: "Abel T. Kassa",
      role: "Senior Fullstack Engineer",
      bio: "Abel designs the core infrastructure, cloud servers, and data integration pathways for our largest ERP and custom enterprise deployments.",
      imageUrl: "/assets/image/abel.png",
      sortOrder: 2,
    },
    {
      id: "3",
      name: "Meseret L. Tesfaye",
      role: "Technical Lead",
      bio: "Meseret leads our digital branding and graphic design wing, bringing modern aesthetic principles and cohesive identity systems to all corporate partners.",
      imageUrl: "/assets/image/meseret.png",
      sortOrder: 3,
    },
    {
      id: "4",
      name: "Seifu M. Alemu",
      role: "Project Manager",
      bio: "Seifu is our reactive programming mastermind. He ensures the front-end code is modular, hyper-performant, and runs beautifully on all platforms.",
      imageUrl: "/assets/image/seifu.png",
      sortOrder: 4,
    },
  ];

  const whyChoose: BenefitRecord[] = [
    {
      id: "wc_1",
      title: "Cutting-Edge Innovation",
      description: "We employ the latest modern engineering libraries, framework environments, and cybernetic architectures to keep you ahead.",
      iconName: "Lightbulb",
      sortOrder: 1,
    },
    {
      id: "wc_2",
      title: "Secured Integrity",
      description: "Deep enterprise security modeling with robust validation gates, encrypted data tunnels, and hardened API microservices.",
      iconName: "Globe",
      sortOrder: 2,
    },
    {
      id: "wc_3",
      title: "Scalable Performance",
      description: "Performance-tuned reactive codebases built for sub-second responses under thousands of simultaneous live user transactions.",
      iconName: "Cpu",
      sortOrder: 3,
    },
  ];

  const coreValues: CoreValueRecord[] = [
    {
      id: "cv_1",
      title: "Excellence",
      amharicTitle: "ብቃት",
      description: "We are committed to delivering excellence in everything we do. From the quality of our solutions to the experience we provide our clients, we strive for the highest standards.",
      iconName: "Star",
      sortOrder: 1,
    },
    {
      id: "cv_2",
      title: "Collaboration",
      amharicTitle: "ትብብር",
      description: "We believe in the power of collaboration and teamwork. We foster a culture of working closely with our clients and partners to achieve mutual success and greater impact.",
      iconName: "Users",
      sortOrder: 2,
    },
    {
      id: "cv_3",
      title: "Innovation",
      amharicTitle: "ፈጠራ",
      description: "We embrace innovation and continuously explore new technologies, tools, and approaches to push the boundaries of what's possible and deliver cutting-edge solutions.",
      iconName: "Flame",
      sortOrder: 3,
    },
    {
      id: "cv_4",
      title: "Integrity",
      amharicTitle: "ታማኝነት",
      description: "We uphold the highest ethical standards and prioritize integrity in all our interactions. We value transparency, honesty, and trust, building long-term relationships based on reliability.",
      iconName: "Scale",
      sortOrder: 4,
    },
    {
      id: "cv_5",
      title: "Customer Focus",
      amharicTitle: "ደንበኛ-ተኮር",
      description: "Our clients are at the center of everything we do. We listen to their needs, understand their challenges, and deliver solutions that meet and exceed expectations.",
      iconName: "Heart",
      sortOrder: 5,
    },
  ];

  const services: ServiceCatalogItem[] = [
    {
      id: "custom-web-apps",
      title: "Custom Web Application Development",
      shortDesc: "Bespoke full-stack web products built with React, Node, and advanced responsive structures.",
      description: "We architect, build, and deploy premium, high-load web applications from scratch. Leveraging React 19, TypeScript, and robust server frameworks, we ensure your product runs perfectly across every browser, device, and network speed.",
      category: "web-dev",
      features: ["Robust state management and real-time updates", "Comprehensive API integrations & secure databases", "SEO optimization and performance audit scoring", "Clean code modularity and full documentation"],
      priceEst: "$2,500 - $8,000",
    },
    {
      id: "api-cloud-integrations",
      title: "API Design & Cloud Integrations",
      shortDesc: "Scalable backend routing, serverless deployments, and secure data orchestration pipelines.",
      description: "Integrate legacy components with modern cloud environments. We write fast, documented RESTful and GraphQL APIs and deploy them to secure Dockerized or serverless hosting providers with complete logging capabilities.",
      category: "web-dev",
      features: ["Secure token-based auth mechanisms", "Scalable third-party API proxy gateways", "Durable PostgreSQL / Firestore persistence layers", "Containerized pipelines for immediate deployment"],
      priceEst: "$1,800 - $5,000",
    },
    {
      id: "corp-website-design",
      title: "Corporate Website Design & Dev",
      shortDesc: "Beautiful, pixel-perfect, and modern interactive brand websites to capture your corporate identity.",
      description: "Your digital storefront deserves premium craftsmanship. We design custom high-contrast layouts featuring delightful scrolling effects, elegant typographic pairing, and strong user-experience models to boost conversions.",
      category: "website-dev",
      features: ["Fluid and responsive desktop-first grids", "Custom interactive visual elements and smooth transitions", "Integrated contact systems and newsletter collection", "CMS integration options for client-side updates"],
      priceEst: "$1,500 - $4,500",
    },
    {
      id: "landing-pages",
      title: "High-Converting Landing Pages",
      shortDesc: "Slick, minimal, and conversion-focused single-view pages for products or campaigns.",
      description: "Convert traffic into loyal customers with highly targeted promotional grids. We craft responsive landing pages focusing on content hierarchy, clear call-to-actions, and ultra-fast page load metrics.",
      category: "website-dev",
      features: ["Dynamic pricing tables and service sliders", "Integrated social proof cards and partner grids", "Lead generation and direct newsletter subscription forms", "Responsive mobile touch-optimized controls"],
      priceEst: "$800 - $2,000",
    },
    {
      id: "logo-design",
      title: "Professional Brand Identity",
      shortDesc: "Unique vector logos and graphic guidelines to establish standard brand recognition.",
      description: "Stand out with a modern, hand-crafted vector logo. We design distinct identity marks representing your company values, paired with color books and digital styling sheets.",
      category: "graphics",
      subCategory: "Logo Design",
      features: ["Hand-crafted vector formats (SVG, PDF, EPS)", "Light and dark theme optimized variants", "Responsive visual mark scale variations", "Complete typography brand pairing guide"],
      priceEst: "$350 - $1,200",
    },
    {
      id: "youtube-graphics",
      title: "YouTube Thumbnail & Banner Art",
      shortDesc: "High-contrast, engaging banners and thumbnails designed for viral organic CTR.",
      description: "Captivate viewers instantly on social media feeds. We produce premium, crisp graphic layouts optimized for readability across both mobile devices and wide television screens.",
      category: "graphics",
      subCategory: "Youtube Thumbnail",
      features: ["Crisp high-resolution visual exporting (PNG/JPEG)", "Optimized color contrast and text scaling for mobile", "Click-through rate (CTR) driven design layouts", "Cohesive brand visual consistency"],
      priceEst: "$150 - $450",
    },
    {
      id: "social-banners",
      title: "Social Media Campaign Banners",
      shortDesc: "Custom advertising and marketing layouts for Facebook, LinkedIn, and Telegram.",
      description: "Launch products confidently with professional marketing creatives. We design responsive banners capturing promotion objectives clearly with elegant spacing and visual structure.",
      category: "graphics",
      subCategory: "Banner",
      features: ["Exact dimensional sizing for multiple platforms", "Cohesive visual rhythm matching brand identity", "Optimized file sizing for lightning-fast loads", "Editable source file package options"],
      priceEst: "$200 - $600",
    },
    {
      id: "erp-financial-module",
      title: "Integrated ERP Financial Division",
      shortDesc: "Comprehensive financial accounting, payroll orchestration, and dynamic auditing.",
      description: "Track revenues, orchestrate payroll divisions, and manage taxes instantly. Our custom ERP system centralizes bookkeeping, automates invoicing, and builds interactive financial sheets.",
      category: "erp-system",
      features: ["Double-entry ledger safety", "Automated payroll and tax division calculations", "Dynamic interactive balance sheets and reports", "Granular user permission authorization levels"],
      priceEst: "$5,000 - $15,000",
    },
    {
      id: "erp-supply-inventory",
      title: "Supply Chain & Stock Control",
      shortDesc: "Real-time stock level monitoring, supplier logs, and automatic purchasing workflows.",
      description: "Never lose track of assets. Our real-time inventory management features barcoding triggers, dynamic low-stock notifications, and automatic draft purchasing orders for suppliers.",
      category: "erp-system",
      features: ["Real-time asset movement tracking", "Low-stock automated trigger events", "Comprehensive supplier directory and pricing sheets", "Dynamic barcoding and serial number trackers"],
      priceEst: "$4,000 - $12,000",
    },
  ];

  const detailedServices: Record<string, DetailedServiceSection> = {
    "web-dev": {
      category: "web-dev",
      title: "Web Application Development",
      bannerImage: "/assets/image/web_banner.jpg",
      introText: "At En-Tech S.C., we engineer elite full-stack web products built with React, Node, and advanced responsive architectures. We focus on security, speed, and clean code principles to solve high-load enterprise challenges.",
      approachTitle: "Our Strategic Engineering Approach",
      approachSteps: [
        { title: "Architecture Design", desc: "Crafting durable blueprints that align database scalability with performant modular routing." },
        { title: "Clean-Code Implementation", desc: "Developing in TypeScript to ensure type safety, robust test coverage, and clear component isolation." },
        { title: "Security Protocols", desc: "Integrating hardened authentication gates and TLS encrypted transit pipelines for maximum data protection." },
      ],
      actionTitle: "Advanced Solutions in Action",
      actionBlocks: [
        {
          image: "/assets/image/web_action1.jpg",
          captionTitle: "Full-Stack Portal",
          captionDesc: "Real-time state synchronization",
          title: "Durable Web Applications",
          desc: "We deploy modular front-end architectures that talk securely to RESTful or GraphQL backends, handling high simultaneous transactions smoothly.",
        },
        {
          image: "/assets/image/web_action2.jpg",
          captionTitle: "Cloud Integration",
          captionDesc: "Hardened secure database tunnels",
          title: "API & Infrastructure Pipelines",
          desc: "Integrating legacy services into high-performance cloud environments with isolated environments, containerized deployments, and active server logs.",
        },
      ],
      deliveredProjects: [
        {
          id: "web-proj-1",
          companyName: "Commercial Bank of Ethiopia",
          projectName: "Financial Analytics Hub",
          label: "Designed and deployed a highly secure, real-time banking intelligence portal monitoring transactional health.",
          imageUrl: "/assets/image/web_project1.jpg",
        },
        {
          id: "web-proj-2",
          companyName: "Logistics SC",
          projectName: "Global Supply Orchestration",
          label: "Created a comprehensive freight-tracking web interface featuring geocoding mapping and automated low-stock warnings.",
          imageUrl: "/assets/image/web_project2.jpg",
        },
      ],
    },
    "website-dev": {
      category: "website-dev",
      title: "Brand & Corporate Websites",
      bannerImage: "/assets/image/website_banner.jpg",
      introText: "Establish a magnificent digital storefront. We design custom responsive layouts featuring beautiful micro-interactions, cohesive typography, and high-conversion marketing funnels built for mobile and desktop screens alike.",
      approachTitle: "How We Design Brand Experiences",
      approachSteps: [
        { title: "Persona Alignment", desc: "Translating your company's core values into a bespoke visual theme with consistent branding guidelines." },
        { title: "Fluid Responsive Grids", desc: "Optimizing typography and graphic ratios to ensure stunning visual rendering across all screens." },
        { title: "Conversion Engineering", desc: "Implementing lead generation forms, location finders, and structured call-to-actions to turn visitors into buyers." },
      ],
      actionTitle: "Stunning Portals in Action",
      actionBlocks: [
        {
          image: "/assets/image/website_action1.jpg",
          captionTitle: "Corporate Web Portal",
          captionDesc: "Clean responsive grid layout",
          title: "Custom Brand Portals",
          desc: "We engineer pixel-perfect, lightning-fast marketing hubs loaded with interactive sliders, custom illustrations, and smooth scroll animations.",
        },
        {
          image: "/assets/image/website_action2.jpg",
          captionTitle: "Lead Generation",
          captionDesc: "Capture funnels optimized for conversion",
          title: "High-Converting Landing Pages",
          desc: "Launch targeted marketing initiatives confidently using structured templates with quick interactive components and strong calls to action.",
        },
      ],
      deliveredProjects: [
        {
          id: "site-proj-1",
          companyName: "Awash Coffee",
          projectName: "Brand Story & Direct Order",
          label: "Designed an elegant, award-winning media portal presenting agricultural origin stories alongside interactive product catalogs.",
          imageUrl: "/assets/image/website_project1.jpg",
        },
        {
          id: "site-proj-2",
          companyName: "Abyssinia Travels",
          projectName: "Booking & Geolocation Suite",
          label: "An immersive, high-conversion tour reservation system integrated with real-time currency conversions and interactive maps.",
          imageUrl: "/assets/image/website_project2.jpg",
        },
      ],
    },
    "graphics": {
      category: "graphics",
      title: "Digital Graphic Art",
      bannerImage: "/assets/image/graphics_banner.jpg",
      introText: "Led by Director of Digital Art Meseret Tesfaye, our graphics division delivers premium visual assets. We create hand-crafted vector logotypes, engaging marketing banners, and click-optimized YouTube graphics designed to drive high organic traffic.",
      approachTitle: "Our Creative Design Process",
      approachSteps: [
        { title: "Conceptual Sketching", desc: "Exploring multiple distinct visual variations based on your brand identity parameters." },
        { title: "Vector Engineering", desc: "Constructing scalable SVG layouts that maintain pristine visual clarity at any size." },
        { title: "High Contrast Optimization", desc: "Fine-tuning colors and typographic weights to secure maximum click-through rates and eye-catching presentation." },
      ],
      actionTitle: "Creative Assets in Action",
      actionBlocks: [
        {
          image: "/assets/image/graphics_action1.jpg",
          captionTitle: "Logo Guideline",
          captionDesc: "Precision vector identity system",
          title: "Bespoke Brand Identity",
          desc: "We design highly memorable logotypes, defining brand palettes and full visual style guides to establish strong recognition.",
        },
        {
          image: "/assets/image/graphics_action2.jpg",
          captionTitle: "Social Creatives",
          captionDesc: "Click-optimized CTR graphics",
          title: "High-Performance Promotional Assets",
          desc: "Maximize social media presence with sharp digital flyers, YouTube banners, and custom graphics tailored for Telegram and LinkedIn.",
        },
      ],
      deliveredProjects: [
        {
          id: "gfx-proj-1",
          companyName: "Tech-SC",
          projectName: "Complete Rebrand Ecosystem",
          label: "Developed custom vector identity assets, color book guidelines, and marketing templates across all corporate touchpoints.",
          imageUrl: "/assets/image/graphics_project1.jpg",
        },
      ],
    },
    "erp-system": {
      category: "erp-system",
      title: "Enterprise ERP & Operations",
      bannerImage: "/assets/image/erp_banner.jpg",
      introText: "Take full control of your institution. We design and configure integrated multi-ledger ERP modules, tracking finance operations, automating supplier purchasing triggers, managing employee payroll, and streamlining stock control.",
      approachTitle: "Our ERP Implementation Framework",
      approachSteps: [
        { title: "Operational Audit", desc: "Analyzing your corporate workflow to isolate bottlenecks in logistics, bookkeeping, or payroll." },
        { title: "Database Migration", desc: "Migrating legacy data securely to scalable, unified relational storage with complete transactional integrity." },
        { title: "Staff Training & Support", desc: "Empowering your managers with easy dashboard documentation and responsive administrative portals." },
      ],
      actionTitle: "Enterprise Systems in Action",
      actionBlocks: [
        {
          image: "/assets/image/erp_action1.jpg",
          captionTitle: "Financial Suite",
          captionDesc: "Double-entry bookkeeping and accounting",
          title: "Integrated Financial Ledger",
          desc: "Consolidate invoicing, payroll tax divisions, and real-time revenue balance sheets under a highly secure, authorized permission module.",
        },
        {
          image: "/assets/image/erp_action2.jpg",
          captionTitle: "Stock Automation",
          captionDesc: "Real-time serial number barcodes",
          title: "Supply Chain & Stock Intelligence",
          desc: "Monitor raw materials and inventory live. Trigger automatic digital purchasing requests the instant stock falls below minimum values.",
        },
      ],
      deliveredProjects: [
        {
          id: "erp-proj-1",
          companyName: "Sheger Manufacturing S.C.",
          projectName: "Operations & HR suite",
          label: "Unified inventory levels, automated purchase orders for 14 overseas suppliers, and automated monthly payroll for 450+ employees.",
          imageUrl: "/assets/image/erp_project1.jpg",
        },
        {
          id: "erp-proj-2",
          companyName: "Yeka Trading Plc",
          projectName: "Multi-Ledger Accounting",
          label: "Consolidated five disparate bookkeeping channels into a single secure Odoo database with real-time localized audit compliance reporting.",
          imageUrl: "/assets/image/erp_project2.jpg",
        },
      ],
    },
  };

  const vacancies: VacancyRecord[] = [
    {
      id: "vac_online_1",
      title: "Full Stack TypeScript & ERP Engineer",
      vacancyNumber: "EN-TE/EXT/0012/2026",
      postedDate: "2026-06-15T09:00:00.000Z",
      vacancyType: "new",
      status: "Open",
      education: "BSc / MSc in Computer Science, Software Engineering, Information Systems, or related field.",
      experience: "2+ years building React, Node.js, PostgreSQL, or Odoo ERP enterprise platforms.",
      placeOfWork: "Addis Ababa Head Office (Hybrid)",
      salary: "As Per The Company's Salary Scale & Attractive Benefits",
      positions: "2 positions",
      appliedDate: "",
      applicationId: "",
      startDate: "2026-06-15",
      endDate: "2026-07-30",
      rolesAndResp: "Architect, develop, test, and deploy scalable full-stack web applications and integrated ERP modules for corporate clients.",
      jobPurpose: "Lead delivery of modular React, TypeScript, and PostgreSQL enterprise systems with clean security practices.",
      applyIn: "Online",
      applyInstructions: "Submit your updated CV (PDF or Word) using the Apply Online portal button before the closing date.",
    },
    {
      id: "past-1",
      title: "Junior Full Stack Developer",
      vacancyNumber: "EN-TE/EXT/0007/2026",
      postedDate: "2026-04-02T13:56:02.285Z",
      vacancyType: "past",
      status: "Submitted",
      education: "Bachelor's Degree in Computer Science, Computer Engineering, Information System, Information Science, Software Engineering, Electrical Engineering or related field. CGPA 3.2 and above. Only 2025 graduates can apply. Age < 25. Exit Exam result ≥ 80.",
      experience: "Work experience is not required.",
      placeOfWork: "Head Office",
      salary: "As Per The Compnay's Salary Scale & Attractive",
      positions: "1 positions",
      appliedDate: "April 2, 2026 at 04:56 PM",
      applicationId: "APP_1775138162270_72KH11",
      startDate: "March 31, 2026 at 03:00 AM",
      endDate: "April 6, 2026 at 03:00 AM (Passed)",
      rolesAndResp: "To design, build, and maintain both front-end and back-end components of web applications, ensuring functionality, performance, and user experience across the full technology stack.",
      jobPurpose: "To design, build, and maintain both front-end and back-end components of web applications, ensuring functionality, performance, and user experience across the full technology stack.",
      applyIn: "In Person",
      applyInstructions: "Deliver non-returnable copies of credentials and CV in person to Head Office, Addis Ababa.",
    },
    {
      id: "past-2",
      title: "Junior Business Analyst",
      vacancyNumber: "EN-TE/EXT/0008/2026",
      postedDate: "2026-04-02T14:15:22.112Z",
      vacancyType: "past",
      status: "Submitted",
      education: "Bachelor's Degree in Computer Science, Computer Engineering, Information System, Information Science, Software Engineering, Electrical Engineering or related field. CGPA 3.2 and above. Only 2025 graduates can apply. Age < 25. Exit Exam result ≥ 80.",
      experience: "Work experience is not required.",
      placeOfWork: "Head Office",
      salary: "As Per The Company's Salary Scale & Attractive",
      positions: "1 positions",
      appliedDate: "April 2, 2026 at 04:56 PM",
      applicationId: "APP_1775138162270_72KH11",
      startDate: "March 31, 2026 at 03:00 AM",
      endDate: "April 6, 2026 at 03:00 AM (Passed)",
      rolesAndResp: "To gather, analyze, and document business requirements, bridging the gap between stakeholders and technical teams to support effective solutions and process improvements.",
      jobPurpose: "To gather, analyze, and document business requirements, bridging the gap between stakeholders and technical teams to support effective solutions and process improvements.",
      applyIn: "In Person",
      applyInstructions: "Deliver non-returnable copies of credentials and CV in person to Head Office, Addis Ababa.",
    },
  ];

  const news: NewsPostRecord[] = [
    {
      id: "news_1",
      title: "En-Tech S.C Launches Enterprise ERP & Cloud Integration Division",
      category: "Enterprise",
      summary: "Empowering Ethiopian manufacturing, banking, and trading enterprises with unified multi-ledger accounting and real-time supply chain intelligence.",
      content: "En-Tech S.C is proud to announce the expansion of our Enterprise ERP & Cloud Integration division in Addis Ababa. Our engineering team now delivers turnkey Odoo Enterprise deployments, custom financial modules, and automated stock control tailored for Ethiopian regulatory and operational workflows.",
      imageUrl: "/assets/image/erp_banner.jpg",
      authorName: "Mr. Enyew Mekete",
      published: true,
      publishedAt: "2026-06-15T09:00:00.000Z",
    },
    {
      id: "news_2",
      title: "Strategic Technology Alliance Strengthening Digital Transformation",
      category: "Partnership",
      summary: "Deepening technical collaboration across cloud infrastructure, cybersecurity, and enterprise networking for corporate clients.",
      content: "Through aligned partnerships across Microsoft, Dell, Cisco, Check Point, and Odoo ecosystems, En-Tech S.C ensures clients receive hardened security, resilient uptime, and modern web engineering built to international standards.",
      imageUrl: "/assets/image/web_banner.jpg",
      authorName: "Sosina G. Egziabher",
      published: true,
      publishedAt: "2026-06-08T11:30:00.000Z",
    },
    {
      id: "news_3",
      title: "Digital Brand & High-Impact Creative Studio Now Open for Bookings",
      category: "Design Studio",
      summary: "Led by Meseret L. Tesfaye, our creative wing crafts vector logos, campaign banners, and conversion-focused corporate websites.",
      content: "Our creative design team combines visual artistry with data-driven UX design. Whether launching a brand-new venture or refreshing an established corporate identity, En-Tech S.C provides end-to-end brand books, social creatives, and responsive web portals.",
      imageUrl: "/assets/image/graphics_banner.jpg",
      authorName: "Meseret L. Tesfaye",
      published: true,
      publishedAt: "2026-05-24T14:00:00.000Z",
    },
  ];

  const theme: ThemeSettingsRecord = {
    defaultMode: "light",
    primaryColor: "#0C4D69",
    actionButtonColor: "#0C4D69",
    accentColor: "#22d3ee",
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
    companyName: "EN-TECH S.C",
    tagline: "Partnering for Excellence",
    supportEmail: "enyewmekete65@gmail.com",
    supportPhone: "+251-943-305937",
    headquarters: "Bole Road, Central Business, Addis Ababa, Ethiopia",
    enforceOtpPolicy: false,
    otpExpiryMinutes: 10,
    projectCategories: [...PROJECT_CATEGORIES],
  };

  const heroSlides: HeroSlideRecord[] = [
    {
      id: 1,
      badge: "Fullstack Engineering",
      title: "Innovative Software Engineering Solutions",
      subtitle: "We craft robust web applications and integrated solutions tailored to streamline operations, engage customers, and scale with your enterprise needs.",
      actionText: "Discover Services",
      secondaryActionText: "Schedule Consultation",
      actionRoute: "service-web",
      imageUrl: "/assets/image/hero_slide1.jpg",
      sortOrder: 1,
      deletedAt: null,
    },
    {
      id: 2,
      badge: "Institutional Scalability",
      title: "Reliable ERP and Enterprise Systems",
      subtitle: "Enhance institutional efficiency with integrated financial, supply chain, HR, and reporting capabilities deployed on secure infrastructure.",
      actionText: "View ERP Systems",
      secondaryActionText: "Talk to Systems Engineer",
      actionRoute: "service-erp",
      imageUrl: "/assets/image/hero_slide2.jpg",
      sortOrder: 2,
      deletedAt: null,
    },
    {
      id: 3,
      badge: "Digital Artistry & Brand",
      title: "Expert Web and Digital Brand Creation",
      subtitle: "Establish a stunning online presence with custom layouts, responsive UI frameworks, and polished digital graphic collateral.",
      actionText: "Explore Web Development",
      secondaryActionText: "Request Design Brief",
      actionRoute: "service-website",
      imageUrl: "/assets/image/hero_slide3.jpg",
      sortOrder: 3,
      deletedAt: null,
    },
    {
      id: 4,
      badge: "Strategic Advisory",
      title: "Strategic Technology Consulting",
      subtitle: "Align your operational goals with advanced digital strategies led by experienced technocrats and solution architects.",
      actionText: "Talk to our Experts",
      secondaryActionText: "Read Office Manifestos",
      actionRoute: "service-graphics",
      imageUrl: "/assets/image/hero_slide4.jpg",
      sortOrder: 4,
      deletedAt: null,
    },
  ];

  const stats: StatRecord[] = [
    { id: "customers", label: "Clients", value: 84, suffix: "+", iconName: "Users" },
    { id: "subscribers", label: "Digital Subscribers", value: 432, suffix: "+", iconName: "MailOpen" },
    { id: "employees", label: "Active Employees", value: 12, suffix: "+", iconName: "Briefcase" },
    { id: "branches", label: "Successfully Delivered Projects", value: 120, suffix: "+", iconName: "Building" },
  ];

  const deliveredProjects: DeliveredProjectRecord[] = [
    {
      id: "proj_sheger_erp",
      projectTitle: "Enterprise Operations & HR Suite",
      companyName: "Sheger Manufacturing S.C.",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/erp_project1.jpg",
      category: "Enterprise System",
      deployLink: "",
      deliveryDate: "2026-03-18",
      description:
        "Unified multi-warehouse inventory levels, automated purchase orders for 14 overseas suppliers, and automated monthly payroll for 450+ employees.",
      clientSector: "Manufacturing & Supply Chain",
      technologies: ["Odoo Enterprise", "PostgreSQL", "Python", "REST API"],
      featured: true,
      sortOrder: 1,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_yeka_erp",
      projectTitle: "Multi-Ledger Financial & Audit ERP",
      companyName: "Yeka Trading Plc",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/erp_project2.jpg",
      category: "Enterprise System",
      deployLink: "",
      deliveryDate: "2026-02-10",
      description:
        "Consolidated five disparate bookkeeping channels into a single secure ERP database with real-time localized audit compliance reporting.",
      clientSector: "Wholesale & Distribution",
      technologies: ["Odoo Accounting", "PostgreSQL", "Docker"],
      featured: true,
      sortOrder: 2,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_cbe_webapp",
      projectTitle: "Financial Analytics Hub",
      companyName: "Commercial Bank of Ethiopia",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/web_project1.jpg",
      category: "Web Application & Website",
      deployLink: "https://www.combanketh.et",
      deliveryDate: "2026-04-04",
      description:
        "Designed and deployed a highly secure, real-time banking intelligence portal monitoring transactional health, branch KPIs, and SLA alerts.",
      clientSector: "Banking & Finance",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL"],
      featured: true,
      sortOrder: 3,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_logistics_webapp",
      projectTitle: "Global Supply Orchestration Portal",
      companyName: "Ethio Logistics SC",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/web_project2.jpg",
      category: "Web Application & Website",
      deployLink: "",
      deliveryDate: "2026-01-22",
      description:
        "Built a freight-tracking web application featuring live route geocoding, dispatch scheduling, and automated low-stock alerts.",
      clientSector: "Transport & Logistics",
      technologies: ["React", "Express", "WebSockets", "Maps API"],
      featured: false,
      sortOrder: 4,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_awash_website",
      projectTitle: "Brand Story & Direct Order Portal",
      companyName: "Awash Highland Coffee",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/website_project1.jpg",
      category: "Web Application & Website",
      deployLink: "https://awashcoffee-showcase.example.com",
      deliveryDate: "2026-03-01",
      description:
        "Designed a responsive corporate storefront presenting Ethiopian coffee origin stories alongside wholesale catalog inquiry funnels.",
      clientSector: "Agro-Export & Retail",
      technologies: ["React", "Tailwind CSS", "SEO Schema"],
      featured: true,
      sortOrder: 5,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_abyssinia_website",
      projectTitle: "Booking & Geolocation Travel Site",
      companyName: "Abyssinia Heritage Travels",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/website_project2.jpg",
      category: "Web Application & Website",
      deployLink: "",
      deliveryDate: "2025-12-14",
      description:
        "Immersive tour reservation website integrated with multi-currency estimation, interactive itinerary maps, and instant lead capture.",
      clientSector: "Hospitality & Tourism",
      technologies: ["TypeScript", "Tailwind CSS", "Interactive Maps"],
      featured: false,
      sortOrder: 6,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_core_software",
      projectTitle: "Automated Payroll & Biometric Sync Engine",
      companyName: "Addis Industrial Group",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/web_action1.jpg",
      category: "Enterprise System",
      deployLink: "",
      deliveryDate: "2026-04-20",
      description:
        "Custom cross-platform desktop and backend software synchronizing attendance terminals directly with tax-compliant payroll disbursements.",
      clientSector: "Industrial Workforce",
      technologies: ["TypeScript", "Electron", "PostgreSQL", "REST API"],
      featured: true,
      sortOrder: 7,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_system_arch",
      projectTitle: "High-Availability Cloud & Branch Network Architecture",
      companyName: "Nib Regional Microfinance",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/web_action2.jpg",
      category: "Enterprise System",
      deployLink: "",
      deliveryDate: "2026-05-02",
      description:
        "Architected redundant database failover, zero-trust VPN tunnels across 18 regional branches, and centralized audit telemetry.",
      clientSector: "Microfinance Infrastructure",
      technologies: ["PostgreSQL HA", "Check Point Security", "Docker", "Nginx"],
      featured: true,
      sortOrder: 8,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_gfx_logo",
      projectTitle: "Complete Brand Rebrand & Vector Identity",
      companyName: "Tech-SC Ethiopia",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/graphics_project1.jpg",
      category: "Graphics Design",
      subCategory: "Logo Design",
      deployLink: "",
      deliveryDate: "2026-02-26",
      description:
        "Developed custom vector logotypes, typography rules, brand color guidelines, and stationery mockups across all corporate touchpoints.",
      clientSector: "Technology & Consulting",
      technologies: ["Vector Branding", "Brand Guidelines", "SVG Assets"],
      featured: true,
      sortOrder: 9,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_gfx_youtube",
      projectTitle: "High-CTR FinTech Explainer Thumbnail Pack",
      companyName: "Zemen Digital Media",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/graphics_action2.jpg",
      category: "Graphics Design",
      subCategory: "YouTube Thumbnail",
      deployLink: "",
      deliveryDate: "2026-04-12",
      description:
        "Crafted a 24-episode YouTube thumbnail system engineered with high-contrast focal typography that boosted organic channel click-through rates.",
      clientSector: "Digital Media & Education",
      technologies: ["Color Grading", "Typography", "CTR Design System"],
      featured: false,
      sortOrder: 10,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_gfx_banner",
      projectTitle: "Corporate Trade Expo & Campaign Banners",
      companyName: "Selam Logistics & Trade",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/graphics_banner.jpg",
      category: "Graphics Design",
      subCategory: "Banner Design",
      deployLink: "",
      deliveryDate: "2026-03-28",
      description:
        "Designed large-format print pull-up banners and synchronized LinkedIn/Telegram digital campaign headers for regional trade fairs.",
      clientSector: "Exhibitions & Trade",
      technologies: ["Print-Ready CMYK", "Social Media Kits", "Illustration"],
      featured: false,
      sortOrder: 11,
      createdAt: now,
      deletedAt: null,
    },
    {
      id: "proj_gfx_menu",
      projectTitle: "Fine Dining Print & QR Digital Menu System",
      companyName: "Kaffa Bistro & Roastery",
      companyLogo: "/assets/image/logo_light.png",
      imageUrl: "/assets/image/graphics_action1.jpg",
      category: "Graphics Design",
      subCategory: "Menu Design",
      deployLink: "",
      deliveryDate: "2026-05-06",
      description:
        "Created bilingual English/Amharic dine-in table menus and matching QR mobile menu layouts celebrating Ethiopian coffee culture.",
      clientSector: "Hospitality & Food Service",
      technologies: ["Editorial Layout", "Print Production", "QR Menu Art"],
      featured: true,
      sortOrder: 12,
      createdAt: now,
      deletedAt: null,
    },
  ];

  return {
    roles,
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
  };
}
