import { useState, useEffect, useMemo } from "react";
import {
  Search,
  ExternalLink,
  Calendar,
  Building2,
  FolderCheck,
  ArrowRight,
  Layers,
} from "lucide-react";
import { useSiteData, resolveAssetUrl } from "../context/SiteDataContext";
import {
  DeliveredProjectItem,
  PROJECT_CATEGORIES,
  GRAPHICS_PROJECT_SUBCATEGORIES,
  ServiceDetail,
} from "../types";
import RecordPagination, { useRecordPagination } from "./RecordPagination";

interface ProjectsViewProps {
  initialCategory?: string;
  initialSubCategory?: string;
  darkMode?: boolean;
  setView: (view: string, subTab?: string) => void;
  onOpenOrderModal: (srv?: ServiceDetail) => void;
}

function isSafeHttpLink(url?: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function formatDeliveryDate(val?: string): string {
  if (!val) return "Delivered";
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  return trimmed;
}

function mapCategoryToOrderService(category: string): ServiceDetail {
  switch (category) {
    case "Enterprise System":
    case "ERP System":
    case "System Design & Development":
      return { id: "erp-system", title: "ERP System Consulting" };
    case "Web Application & Website":
    case "Website Design & Development":
      return { id: "website-dev", title: "Website Design & Development" };
    case "Graphics Design":
      return { id: "graphics", title: "Graphics Design Services" };
    default:
      return { id: "web-dev", title: "Web Design & Development" };
  }
}

export default function ProjectsView({
  initialCategory = "All",
  initialSubCategory = "All",
  darkMode = false,
  setView,
  onOpenOrderModal,
}: ProjectsViewProps) {
  const { deliveredProjects, theme } = useSiteData();
  const activeCategories = useMemo(
    () =>
      theme.projectCategories && theme.projectCategories.length > 0
        ? theme.projectCategories
        : [...PROJECT_CATEGORIES],
    [theme.projectCategories]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "All");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(initialSubCategory || "All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (initialCategory) setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (initialSubCategory) setSelectedSubCategory(initialSubCategory);
  }, [initialSubCategory]);

  const graphicsSubCategories = useMemo(() => {
    const set = new Set<string>(GRAPHICS_PROJECT_SUBCATEGORIES);
    for (const p of deliveredProjects) {
      if (p.category === "Graphics Design" && p.subCategory?.trim()) {
        set.add(p.subCategory.trim());
      }
    }
    return Array.from(set);
  }, [deliveredProjects]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: deliveredProjects.length };
    for (const cat of activeCategories) counts[cat] = 0;
    for (const p of deliveredProjects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [deliveredProjects, activeCategories]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deliveredProjects.filter((proj: DeliveredProjectItem) => {
      if (selectedCategory !== "All" && proj.category !== selectedCategory) return false;
      if (
        selectedCategory === "Graphics Design" &&
        selectedSubCategory !== "All" &&
        (proj.subCategory || "").toLowerCase() !== selectedSubCategory.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return [
        proj.projectTitle,
        proj.companyName,
        proj.category,
        proj.subCategory,
        proj.clientSector,
        proj.description,
        ...(proj.technologies || []),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [deliveredProjects, selectedCategory, selectedSubCategory, searchQuery]);

  const pag = useRecordPagination(filteredProjects, 10);

  return (
    <div id="delivered-projects-page" className="py-16 bg-white text-[#0C4D69] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#0C4D69]/15 pb-8">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-[#0C4D69]/75 font-extrabold block">
              Client Delivery Portfolio
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0C4D69] [text-wrap:balance]">
              Successfully Delivered Projects
            </h1>
            <p className="text-sm text-[#0C4D69]/80 leading-relaxed">
              Verified software deployments, enterprise ERP rollouts, custom web systems, and brand design deliverables shipped for organizations across Ethiopia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenOrderModal()}
              className="px-5 py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-bold rounded-xl text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Request Similar Solution</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar + Search */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project Categories">
              {["All", ...activeCategories].map((cat) => {
                const active = selectedCategory === cat;
                const count = categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedSubCategory("All");
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                      active
                        ? "bg-[#0C4D69] text-white border-[#0C4D69]"
                        : "bg-white text-[#0C4D69] border-[#0C4D69]/20 hover:border-[#0C4D69]"
                    }`}
                  >
                    {cat === "All" ? `All Projects (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-4 h-4 text-[#0C4D69]/60 absolute left-3.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search project, company, or stack..."
                className="w-full pl-10 pr-4 py-2 bg-[#0C4D69]/5 border border-[#0C4D69]/20 rounded-xl text-xs text-[#0C4D69] placeholder-[#0C4D69]/55 focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/25"
              />
            </div>
          </div>

          {/* Conditional Graphics Sub-Category Controls */}
          {selectedCategory === "Graphics Design" && (
            <div className="p-4 rounded-xl bg-[#0C4D69]/5 border border-[#0C4D69]/15 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#0C4D69]/80 mr-1 inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Graphics Specialty:
              </span>
              {["All", ...graphicsSubCategories].map((sub) => {
                const active = selectedSubCategory.toLowerCase() === sub.toLowerCase();
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubCategory(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                      active
                        ? "bg-[#0C4D69] text-white border-[#0C4D69]"
                        : "bg-white text-[#0C4D69] border-[#0C4D69]/20 hover:border-[#0C4D69]"
                    }`}
                  >
                    {sub === "All" ? "All Graphics" : sub}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Project Cards Grid */}
        {filteredProjects.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border-2 border-dashed border-[#0C4D69]/20 space-y-3">
            <FolderCheck className="w-10 h-10 text-[#0C4D69]/40 mx-auto" />
            <p className="text-sm font-bold text-[#0C4D69]">No delivered projects match the selected filter.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedSubCategory("All");
                setSearchQuery("");
              }}
              className="px-4 py-2 border border-[#0C4D69] text-[#0C4D69] rounded-xl text-xs font-bold cursor-pointer hover:bg-[#0C4D69]/5"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pag.paginatedItems.map((project) => {
                const hasLiveUrl = isSafeHttpLink(project.deployLink);
                return (
                  <article
                    key={project.id}
                    className="group bg-white rounded-2xl border-2 border-[#0C4D69]/20 hover:border-[#0C4D69] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-lg"
                  >
                    <div>
                      <div className="relative aspect-[16/10] bg-gradient-to-br from-[#0C4D69]/15 to-cyan-500/10 overflow-hidden border-b border-[#0C4D69]/15">
                        <img
                          src={resolveAssetUrl(project.imageUrl)}
                          alt={project.projectTitle}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      </div>

                      <div className="p-5 space-y-3">
                        {/* Unboxed Metadata Line (Anti-Pill Discipline) */}
                        <div className="text-[11px] font-mono font-bold text-[#0C4D69]/75 tracking-tight">
                          {project.category}
                          {project.subCategory ? ` · ${project.subCategory}` : ""}
                          {` · ${formatDeliveryDate(project.deliveryDate)}`}
                        </div>

                        {/* Company Logo + Name */}
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg border border-[#0C4D69]/20 bg-white flex items-center justify-center p-1 shrink-0 overflow-hidden">
                            {project.companyLogo ? (
                              <img
                                src={resolveAssetUrl(project.companyLogo)}
                                alt={project.companyName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <Building2 className="w-4 h-4 text-[#0C4D69]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#0C4D69] truncate">
                              {project.companyName}
                            </div>
                            {project.clientSector && (
                              <div className="text-[11px] text-[#0C4D69]/65 truncate">{project.clientSector}</div>
                            )}
                          </div>
                        </div>

                        <h2 className="text-base font-black text-[#0C4D69] leading-snug">
                          {project.projectTitle}
                        </h2>

                        <p className="text-xs text-[#0C4D69]/80 leading-relaxed line-clamp-3">
                          {project.description}
                        </p>

                        {project.technologies && project.technologies.length > 0 && (
                          <div className="text-[11px] font-mono text-[#0C4D69]/70 pt-1">
                            {project.technologies.join(" · ")}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-[#0C4D69]/10">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0C4D69]/70">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDeliveryDate(project.deliveryDate)}
                      </span>

                      <div className="flex items-center gap-2">
                        {hasLiveUrl && (
                          <a
                            href={project.deployLink!.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0C4D69]/30 hover:border-[#0C4D69] text-[11px] font-bold text-[#0C4D69] transition-colors"
                          >
                            <span>Live Site</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenOrderModal(mapCategoryToOrderService(project.category))}
                          className="px-3 py-1.5 rounded-lg bg-[#0C4D69] hover:bg-[#083447] text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          Order Similar
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <RecordPagination {...pag} darkMode={darkMode} label="projects" />
          </>
        )}

        {/* Bottom CTA */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0C4D69]/5 border-2 border-[#0C4D69]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#0C4D69]/75 font-extrabold block">
              Start Your Project
            </span>
            <h3 className="text-lg font-extrabold text-[#0C4D69]">
              Ready to build your ERP, custom software, web platform, or brand identity?
            </h3>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setView("contact")}
              className="px-5 py-2.5 border-2 border-[#0C4D69] text-[#0C4D69] hover:bg-[#0C4D69]/5 font-bold rounded-xl text-xs uppercase tracking-wider cursor-pointer"
            >
              Contact Team
            </button>
            <button
              type="button"
              onClick={() => onOpenOrderModal()}
              className="px-5 py-2.5 bg-[#0C4D69] hover:bg-[#083447] text-white font-bold rounded-xl text-xs uppercase tracking-wider cursor-pointer"
            >
              Apply to Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
