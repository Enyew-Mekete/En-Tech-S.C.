import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  HERO_SLIDES,
  BENEFITS,
  SERVICES_DATA,
  TEAM_MEMBERS,
  STATS,
  PARTNERS,
  DETAILED_SERVICES_MAP,
} from "../data";
import {
  CoreServiceCard,
  PartnerItem,
  TeamMember,
  BenefitItem,
  CoreValueItem,
  ServiceDetail,
  DetailedServiceData,
  DeliveredProjectItem,
  VacancyItem,
  NewsPost,
  ThemeSettings,
  HeroSlide,
  StatItem,
  PROJECT_CATEGORIES,
} from "../types";

export function resolveAssetUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const clean = url.startsWith("/") ? url.slice(1) : url;
  return `${import.meta.env.BASE_URL}${clean}`;
}

interface SiteDataState {
  coreServices: CoreServiceCard[];
  partners: PartnerItem[];
  management: TeamMember[];
  whyChoose: BenefitItem[];
  coreValues: CoreValueItem[];
  services: ServiceDetail[];
  detailedServices: Record<string, DetailedServiceData>;
  deliveredProjects: DeliveredProjectItem[];
  vacancies: VacancyItem[];
  news: NewsPost[];
  theme: ThemeSettings;
  heroSlides: HeroSlide[];
  stats: StatItem[];
  loading: boolean;
  refreshContent: () => Promise<void>;
}

const DEFAULT_CORE_SERVICES: CoreServiceCard[] = [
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

const DEFAULT_CORE_VALUES: CoreValueItem[] = [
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

const DEFAULT_THEME: ThemeSettings = {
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

const SiteDataContext = createContext<SiteDataState | null>(null);

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [coreServices, setCoreServices] = useState<CoreServiceCard[]>(DEFAULT_CORE_SERVICES);
  const [partners, setPartners] = useState<PartnerItem[]>(PARTNERS);
  const [management, setManagement] = useState<TeamMember[]>(TEAM_MEMBERS);
  const [whyChoose, setWhyChoose] = useState<BenefitItem[]>(BENEFITS);
  const [coreValues, setCoreValues] = useState<CoreValueItem[]>(DEFAULT_CORE_VALUES);
  const [services, setServices] = useState<ServiceDetail[]>(SERVICES_DATA);
  const [detailedServices, setDetailedServices] = useState<Record<string, DetailedServiceData>>(DETAILED_SERVICES_MAP);
  const [deliveredProjects, setDeliveredProjects] = useState<DeliveredProjectItem[]>([]);
  const [vacancies, setVacancies] = useState<VacancyItem[]>([]);
  const [news, setNews] = useState<NewsPost[]>([]);
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [stats, setStats] = useState<StatItem[]>(STATS);
  const [loading, setLoading] = useState(true);

  const refreshContent = useCallback(async () => {
    try {
      const res = await fetch("/api/content");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.coreServices)) setCoreServices(data.coreServices);
      if (Array.isArray(data.partners)) setPartners(data.partners);
      if (Array.isArray(data.management)) setManagement(data.management);
      if (Array.isArray(data.whyChoose)) setWhyChoose(data.whyChoose);
      if (Array.isArray(data.coreValues)) setCoreValues(data.coreValues);
      if (Array.isArray(data.services)) setServices(data.services);
      if (data.detailedServices) setDetailedServices(data.detailedServices);
      if (Array.isArray(data.deliveredProjects)) setDeliveredProjects(data.deliveredProjects);
      if (Array.isArray(data.vacancies)) setVacancies(data.vacancies);
      if (Array.isArray(data.news)) setNews(data.news);
      if (data.theme) {
        setTheme({
          ...DEFAULT_THEME,
          ...data.theme,
          projectCategories:
            Array.isArray(data.theme.projectCategories) && data.theme.projectCategories.length > 0
              ? data.theme.projectCategories
              : [...PROJECT_CATEGORIES],
        });
      }
      if (Array.isArray(data.heroSlides)) setHeroSlides(data.heroSlides);
      if (Array.isArray(data.stats)) setStats(data.stats);
    } catch (err) {
      console.error("Error loading dynamic content:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  useEffect(() => {
    const root = document.documentElement.style;
    const primary = theme.primaryColor || "#0C4D69";
    root.setProperty("--brand-primary", primary);
    root.setProperty("--action-btn-color", theme.actionButtonColor || primary);
    root.setProperty("--brand-accent", theme.accentColor || "#22d3ee");
    root.setProperty("--dark-border-color", theme.darkBorderColor || "#FAEA07");
    root.setProperty("--card-border-color", theme.cardBorderColor || "#E2E8F0");
    root.setProperty("--card-display-width", theme.cardDisplayMethod === "2px" ? "2px" : "1px");
    root.setProperty("--card-bg-color", theme.cardBgColor || "#FFFFFF");
    root.setProperty("--sidebar-bg-color", theme.sidebarBgColor || "#FFFFFF");
    root.setProperty("--sidebar-text-color", theme.sidebarTextColor || "#0F172A");
    root.setProperty("--page-title-color", theme.pageTitleColor || primary);
    root.setProperty("--table-border-color", theme.tableBorderColor || "#E2E8F0");
    root.setProperty("--table-header-color", theme.tableHeaderColor || "#475569");
    root.setProperty("--workspace-bg-color", theme.workspaceBgColor || "#F8FAFC");
    root.setProperty("--workspace-text-color", theme.workspaceTextColor || "#0F172A");
  }, [theme]);

  return (
    <SiteDataContext.Provider
      value={{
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
        loading,
        refreshContent,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error("useSiteData must be used inside SiteDataProvider");
  return ctx;
}
