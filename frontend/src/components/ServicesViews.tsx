import { useState, useEffect } from "react";
<<<<<<< HEAD
import { Sparkles, Search, ChevronRight, ExternalLink, Calendar, Building2, ArrowRight } from "lucide-react";
import { useSiteData, resolveAssetUrl } from "../context/SiteDataContext";
import { GRAPHICS_PROJECT_SUBCATEGORIES } from "../types";
=======
import { Check, ArrowRight, Sparkles, Layout, Palette, FileCode, Server, Search, ChevronRight, ExternalLink } from "lucide-react";
import { DETAILED_SERVICES_MAP } from "../data";
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b

interface ServicesViewsProps {
  category: "web-dev" | "website-dev" | "graphics" | "erp-system";
  initialSubTab?: string;
  setView: (view: string, subTab?: string) => void;
  onOpenOrderModal: (srv?: any) => void;
}

<<<<<<< HEAD
export default function ServicesViews({ category, initialSubTab = "All", setView, onOpenOrderModal }: ServicesViewsProps) {
  const { detailedServices, services, deliveredProjects } = useSiteData();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGraphicsSubTab, setActiveGraphicsSubTab] = useState(initialSubTab || "All");

  useEffect(() => {
    if (category === "graphics") {
      setActiveGraphicsSubTab(initialSubTab || "All");
    }
  }, [initialSubTab, category]);

  const detailedData = detailedServices[category];
  const categoryItems = services.filter((s) => s.category === category);

  const matchingDynamicProjects = deliveredProjects.filter((p) => {
    if (category === "erp-system") {
      return (
        p.category === "Enterprise System" ||
        p.category === "ERP System" ||
        p.category === "System Design & Development"
      );
    }
    if (category === "web-dev") {
      return (
        p.category === "Web Application & Website" ||
        p.category === "Web Application Design & Development" ||
        p.category === "Software Development"
      );
    }
    if (category === "website-dev") {
      return (
        p.category === "Web Application & Website" ||
        p.category === "Website Design & Development"
      );
    }
    if (category === "graphics") {
      if (p.category !== "Graphics Design") return false;
      if (activeGraphicsSubTab && activeGraphicsSubTab !== "All") {
        return (p.subCategory || "").toLowerCase() === activeGraphicsSubTab.toLowerCase();
      }
      return true;
    }
    return false;
  });
=======
export default function ServicesViews({ category, initialSubTab = "Logo Design", setView, onOpenOrderModal }: ServicesViewsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGraphicsSubTab, setActiveGraphicsSubTab] = useState(initialSubTab);

  // Sync Graphics Subtab choice when navigating from outside
  useEffect(() => {
    if (initialSubTab) {
      setActiveGraphicsSubTab(initialSubTab);
    }
  }, [initialSubTab, category]);

  // Extract the main service detail layout based on active category
  const detailedData = DETAILED_SERVICES_MAP[category];
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b

  if (!detailedData) {
    return (
      <div className="py-24 text-center">
        <p className="text-slate-500">Service data not found.</p>
<<<<<<< HEAD
        <button onClick={() => setView("home")} className="mt-4 px-4 py-2 bg-[#0C4D69] text-white rounded-lg cursor-pointer">
=======
        <button onClick={() => setView("home")} className="mt-4 px-4 py-2 bg-[#0C4D69] text-white rounded-lg">
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          Back to Home
        </button>
      </div>
    );
  }

<<<<<<< HEAD
=======
  // Define database of other services for the search engine
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
  const searchIndex = [
    {
      id: "web-dev",
      route: "service-web",
      title: "Web Design & Development",
      shortDesc: "Complete architectural structuring, UI designing, and full-stack implementation of robust modern web properties using React & Tailwind.",
      image: `${import.meta.env.BASE_URL}assets/image/services_web.jpg`,
<<<<<<< HEAD
      keywords: "coding terminal backend api logic server vite custom ui",
=======
      keywords: "coding terminal backend api logic server vite custom ui"
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
    },
    {
      id: "website-dev",
      route: "service-website",
      title: "Website Design & Development",
      shortDesc: "Corporate showcase networks, responsive marketing portals, lead funnels, and fluid grid systems optimized for desktops & mobiles.",
      image: `${import.meta.env.BASE_URL}assets/image/services_website.jpg`,
<<<<<<< HEAD
      keywords: "showcase responsive layout lead capture contact geolocation map",
=======
      keywords: "showcase responsive layout lead capture contact geolocation map"
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
    },
    {
      id: "graphics",
      route: "service-graphics",
      title: "Graphics Design (All Assets)",
      shortDesc: "Premium vector corporate logo creation, high-click promotional banners, and click-optimized Youtube thumbnails.",
      image: `${import.meta.env.BASE_URL}assets/image/services_graphics.jpg`,
<<<<<<< HEAD
      keywords: "logo vectors digital banners youtube thumbnail brand guide ctr",
=======
      keywords: "logo vectors digital banners youtube thumbnail brand guide ctr"
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
    },
    {
      id: "erp-system",
      route: "service-erp",
      title: "ERP System Consulting",
      shortDesc: "Comprehensive implementation, custom configuration, technical database migrations, and active support for Odoo and custom systems.",
      image: `${import.meta.env.BASE_URL}assets/image/services_erp.jpg`,
<<<<<<< HEAD
      keywords: "erp consulting odoo logistics database migration integration training",
    },
  ];

  const filteredServices = searchIndex.filter((item) => {
    if (item.id === category) return false;
    if (!searchQuery.trim()) return true;
=======
      keywords: "erp consulting odoo logistics database migration integration training"
    }
  ];

  // Filter other services based on user search query
  const filteredServices = searchIndex.filter(item => {
    // Exclude current service from search list
    if (item.id === category) return false;

    if (!searchQuery.trim()) return true; // Show all other services by default

>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.shortDesc.toLowerCase().includes(query) ||
      item.keywords.toLowerCase().includes(query)
    );
  });

  const handleServiceSelect = (route: string) => {
    setSearchQuery("");
    setView(route);
  };

  return (
    <div id="service-dedicated-template" className="py-12 bg-white text-[#0C4D69] transition-colors duration-300">
      <div className="w-[99.9%] mx-auto px-1 sm:px-2 lg:px-3">

<<<<<<< HEAD
        <div className="bg-white rounded-2xl border-2 border-[#0C4D69]/20 shadow-xl overflow-hidden p-6 sm:p-12 space-y-12 w-full">
=======
        {/* --- MAIN WHITE CARD --- */}
        <div className="bg-white rounded-2xl border-2 border-[#0C4D69]/20 shadow-xl overflow-hidden p-6 sm:p-12 space-y-12 w-full">
          
          {/* 1. Centered Title Heading */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans tracking-tight text-[#0C4D69]">
              {detailedData.title}
            </h1>
<<<<<<< HEAD
            <div className="w-full h-[2px] bg-[#0C4D69]/80 mt-4" />
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-md border border-[#0C4D69]/10 h-64 sm:h-80">
            <img
              src={resolveAssetUrl(detailedData.bannerImage)}
=======
            {/* SOLID CYAN/TEAL DIVIDER LINE */}
            <div className="w-full h-[2px] bg-[#0C4D69]/80 mt-4" />
          </div>

          {/* 2. Main Illustration Banner */}
          <div className="relative rounded-2xl overflow-hidden shadow-md border border-[#0C4D69]/10 h-64 sm:h-80">
            <img
              src={detailedData.bannerImage}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
              alt={detailedData.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
          </div>

<<<<<<< HEAD
=======
          {/* 3. Executive Introduction */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <p className="text-sm text-[#0C4D69]/90 leading-relaxed text-justify font-sans">
            {detailedData.introText}
          </p>

<<<<<<< HEAD
          {/* Dynamic Catalog Offerings for this category */}
          {categoryItems.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold font-sans text-[#0C4D69]">Service Packages & Solutions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryItems.map((pkg) => (
                  <div key={pkg.id} className="p-5 rounded-xl border-2 border-[#0C4D69]/20 bg-[#0C4D69]/5 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-[#0C4D69]">{pkg.title}</h3>
                        {pkg.priceEst && (
                          <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-[#0C4D69] text-white rounded">
                            {pkg.priceEst}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#0C4D69]/80">{pkg.shortDesc}</p>
                      {pkg.features && pkg.features.length > 0 && (
                        <ul className="pt-1 space-y-1 text-[11px] text-[#0C4D69]/85">
                          {pkg.features.map((f, i) => (
                            <li key={i}>• {f}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="pt-3">
                      <button
                        onClick={() => onOpenOrderModal(pkg)}
                        className="px-4 py-2 bg-[#0C4D69] hover:bg-[#083447] text-white font-bold rounded-lg text-[11px] uppercase tracking-wider cursor-pointer"
                      >
                        Order Package
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Approach Bullets */}
=======
          {/* 4. Our Approach Bullets Section */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="space-y-6">
            <h2 className="text-lg sm:text-xl font-bold font-sans text-[#0C4D69]">
              {detailedData.approachTitle}
            </h2>

            <ul className="grid grid-cols-1 gap-4 font-sans text-xs">
              {detailedData.approachSteps.map((step, index) => (
                <li key={index} className="flex gap-3 items-start leading-relaxed text-[#0C4D69]/85">
                  <span className="inline-block mt-1 text-[#0C4D69] font-extrabold text-base shrink-0">•</span>
                  <div>
                    <strong className="text-[#0C4D69] font-bold">{step.title}:</strong>{" "}
                    <span>{step.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

<<<<<<< HEAD
          {/* Action Blocks */}
=======
          {/* 5. Service In Action Alternating Grid Blocks */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="space-y-8">
            <h2 className="text-lg sm:text-xl font-bold font-sans text-[#0C4D69] pb-2 border-b border-[#0C4D69]/20">
              {detailedData.actionTitle}
            </h2>

            <div className="space-y-12">
              {detailedData.actionBlocks.map((block, index) => {
                const isEven = index % 2 === 1;
                return (
                  <div
                    key={index}
                    className={`flex flex-col ${isEven ? "md:flex-row-reverse" : "md:flex-row"} gap-6 items-center`}
                  >
<<<<<<< HEAD
=======
                    {/* Left Column: Image with beautiful caption card inside a frame */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
                    <div className="w-full md:w-[45%] shrink-0">
                      <div className="bg-[#0C4D69]/5 p-2.5 rounded-2xl border border-[#0C4D69]/20 shadow-sm">
                        <div className="relative rounded-xl overflow-hidden aspect-[16/11] border border-[#0C4D69]/20">
                          <img
<<<<<<< HEAD
                            src={resolveAssetUrl(block.image)}
=======
                            src={block.image}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
                            alt={block.captionTitle}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
<<<<<<< HEAD
                          <div className="absolute inset-x-0 bottom-0 bg-[#0C4D69]/95 text-white p-2.5 text-[10px] space-y-0.5 border-t border-[#0C4D69]/20 leading-tight">
                            <span className="block font-bold tracking-wide text-cyan-300">{block.captionTitle}</span>
                            <span className="block text-[8px] text-slate-100/90 font-sans truncate">{block.captionDesc}</span>
=======
                          {/* Dark Caption Card at the bottom of the image frame */}
                          <div className="absolute inset-x-0 bottom-0 bg-[#0C4D69]/95 text-white p-2.5 text-[10px] space-y-0.5 border-t border-[#0C4D69]/20 leading-tight">
                            <span className="block font-bold tracking-wide text-cyan-300">
                              {block.captionTitle}
                            </span>
                            <span className="block text-[8px] text-slate-100/90 font-sans truncate">
                              {block.captionDesc}
                            </span>
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
                          </div>
                        </div>
                      </div>
                    </div>

<<<<<<< HEAD
                    <div className="flex-1 space-y-3 text-left">
                      <h3 className="text-base font-extrabold font-sans text-[#0C4D69] leading-snug">{block.title}</h3>
                      <p className="text-xs text-[#0C4D69]/85 leading-relaxed font-sans">{block.desc}</p>
=======
                    {/* Right Column: Detailed Scenario Description */}
                    <div className="flex-1 space-y-3 text-left">
                      <h3 className="text-base font-extrabold font-sans text-[#0C4D69] leading-snug">
                        {block.title}
                      </h3>
                      <p className="text-xs text-[#0C4D69]/85 leading-relaxed font-sans">
                        {block.desc}
                      </p>
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

<<<<<<< HEAD
          {/* Delivered Projects */}
          {(matchingDynamicProjects.length > 0 || (detailedData.deliveredProjects && detailedData.deliveredProjects.length > 0)) && (
            <div className="space-y-6 pt-6 border-t border-[#0C4D69]/20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-bold font-sans text-[#0C4D69]">
                    Successfully Delivered Projects
                  </h2>
                  <p className="text-xs text-[#0C4D69]/70">
                    Industry-proven solutions and creative assets delivered by En-Tech S.C.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView("projects")}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0C4D69] hover:underline cursor-pointer shrink-0"
                >
                  View Full Portfolio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {category === "graphics" && (
                <div className="flex flex-wrap gap-2">
                  {["All", ...GRAPHICS_PROJECT_SUBCATEGORIES].map((sub) => {
                    const active = activeGraphicsSubTab.toLowerCase() === sub.toLowerCase();
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setActiveGraphicsSubTab(sub)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                          active
                            ? "bg-[#0C4D69] text-white border-[#0C4D69]"
                            : "bg-white text-[#0C4D69] border-[#0C4D69]/20 hover:border-[#0C4D69]"
                        }`}
                      >
                        {sub === "All" ? "All Graphics Design" : sub}
                      </button>
                    );
                  })}
                </div>
              )}

              {matchingDynamicProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {matchingDynamicProjects.map((project) => {
                    const liveHref =
                      project.deployLink && /^https?:\/\//i.test(project.deployLink.trim())
                        ? project.deployLink.trim()
                        : "";
                    return (
                      <div
                        key={project.id}
                        className="group bg-white rounded-xl border-2 border-[#0C4D69]/20 overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                      >
                        <div className="relative overflow-hidden aspect-[16/10] bg-slate-100 border-b border-[#0C4D69]/20">
                          <img
                            src={resolveAssetUrl(project.imageUrl)}
                            alt={project.projectTitle}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                          />
                        </div>

                        <div className="p-4 flex-grow space-y-2">
                          <div className="text-[11px] font-mono font-bold text-[#0C4D69]/75">
                            {project.category}
                            {project.subCategory ? ` · ${project.subCategory}` : ""}
                            {project.deliveryDate ? ` · ${project.deliveryDate}` : ""}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border border-[#0C4D69]/20 bg-white flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
                              {project.companyLogo ? (
                                <img
                                  src={resolveAssetUrl(project.companyLogo)}
                                  alt={project.companyName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Building2 className="w-3.5 h-3.5 text-[#0C4D69]" />
                              )}
                            </div>
                            <span className="text-xs font-extrabold text-[#0C4D69]">{project.companyName}</span>
                          </div>
                          <h4 className="text-sm font-extrabold text-[#0C4D69]">{project.projectTitle}</h4>
                          <p className="text-xs text-[#0C4D69]/80 leading-relaxed text-justify">{project.description}</p>
                        </div>

                        <div className="p-4 pt-0 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#0C4D69]/70 font-semibold">
                            <Calendar className="w-3.5 h-3.5" />
                            {project.deliveryDate}
                          </span>
                          {liveHref && (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0C4D69] hover:underline uppercase tracking-wider"
                            >
                              Live Project
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(detailedData.deliveredProjects || []).map((project) => (
                    <div
                      key={project.id}
                      className="group bg-white rounded-xl border-2 border-[#0C4D69]/20 overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                    >
                      <div className="relative overflow-hidden aspect-[16/10] bg-slate-100 border-b border-[#0C4D69]/20">
                        <img
                          src={resolveAssetUrl(project.imageUrl)}
                          alt={project.projectName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0C4D69]/90 text-white font-mono text-[9px] font-extrabold uppercase rounded shadow-sm tracking-wider">
                          {project.companyName}
                        </span>
                      </div>

                      <div className="p-4 flex-grow space-y-2">
                        <h4 className="text-sm font-extrabold text-[#0C4D69] group-hover:underline transition-colors">
                          {project.projectName}
                        </h4>
                        <p className="text-xs text-[#0C4D69]/80 leading-relaxed text-justify">{project.label}</p>
                      </div>

                      {project.link && /^https?:\/\//i.test(project.link) && (
                        <div className="p-4 pt-0">
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#0C4D69] hover:underline uppercase tracking-wider"
                          >
                            Explore Project
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

=======
          {/* 5.5. Delivered Projects Showcase Section */}
          {detailedData.deliveredProjects && detailedData.deliveredProjects.length > 0 && (
            <div className="space-y-6 pt-6 border-t border-[#0C4D69]/20">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold font-sans text-[#0C4D69]">
                  Delivered Projects
                </h2>
                <p className="text-xs text-[#0C4D69]/70">
                  A curated collection of industry-proven solutions deployed successfully by En-Tech S.C.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {detailedData.deliveredProjects.map((project) => (
                  <div
                    key={project.id}
                    className="group bg-white rounded-xl border-2 border-[#0C4D69]/20 overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                  >
                    {/* Project Image Frame */}
                    <div className="relative overflow-hidden aspect-[16/10] bg-slate-100 border-b border-[#0C4D69]/20">
                      <img
                        src={project.imageUrl}
                        alt={project.projectName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                      />
                      {/* Company Name Badge over the Image */}
                      <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0C4D69]/90 text-white font-mono text-[9px] font-extrabold uppercase rounded shadow-sm tracking-wider">
                        {project.companyName}
                      </span>
                    </div>

                    {/* Project Info Block */}
                    <div className="p-4 flex-grow space-y-2">
                      <h4 className="text-sm font-extrabold text-[#0C4D69] group-hover:underline transition-colors">
                        {project.projectName}
                      </h4>
                      <p className="text-xs text-[#0C4D69]/80 leading-relaxed text-justify">
                        {project.label}
                      </p>
                    </div>

                    {/* Optional Link Button */}
                    {project.link && (
                      <div className="p-4 pt-0">
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#0C4D69] hover:underline transition-colors uppercase tracking-wider"
                        >
                          Explore Project
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CTA Action button to directly order this service */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="p-6 bg-[#0C4D69]/5 rounded-xl border-2 border-[#0C4D69]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="block text-[10px] font-mono text-[#0C4D69] uppercase tracking-widest font-extrabold">Ready to streamline?</span>
              <span className="block text-sm font-bold font-sans text-[#0C4D69] mt-0.5">Let En-Tech S.C craft custom {detailedData.title} assets today.</span>
            </div>
            <button
              onClick={() => onOpenOrderModal({ id: category, title: detailedData.title })}
<<<<<<< HEAD
              className="px-6 py-3 bg-[#0C4D69] text-white hover:bg-[#083447] font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-[0_4px_14px_rgba(12,77,105,0.25)] cursor-pointer shrink-0"
=======
              className="px-6 py-3 bg-[#0C4D69] text-white hover:bg-cyan-750 font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-[0_4px_14px_rgba(12,77,105,0.25)] cursor-pointer shrink-0"
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
            >
              Apply to Order
            </button>
          </div>

<<<<<<< HEAD
=======
          {/* 6. Back Button */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="text-center pt-4">
            <button
              onClick={() => setView("home")}
              className="px-8 py-2.5 border-2 border-[#0C4D69] text-[#0C4D69] hover:bg-[#0C4D69]/5 font-bold rounded-xl text-xs tracking-wider transition-all uppercase cursor-pointer"
            >
              Back to Services
            </button>
          </div>
<<<<<<< HEAD
        </div>

        {/* Inline Interactive Search */}
=======

        </div>

        {/* --- INLINE INTERACTIVE SEARCH FORM (Image & Description Format) --- */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
        <div className="mt-12 bg-white rounded-2xl border-2 border-[#0C4D69]/20 shadow-lg p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-[#0C4D69] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              Discover Other Core Technical Solutions
            </h3>
            <p className="text-xs text-[#0C4D69]/70">
<<<<<<< HEAD
              Type keywords below to explore En-Tech S.C&apos;s other major pipelines. Select any result to transition directly to its full structured details.
            </p>
          </div>

=======
              Type keywords below to explore En-Tech S.C's other major pipelines. Select any result to transition directly to its full structured details.
            </p>
          </div>

          {/* Search Input field */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          <div className="relative">
            <input
              type="text"
              placeholder="Query other systems (e.g. website, erp, graphics, custom logic)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#0C4D69]/5 border border-[#0C4D69]/20 rounded-xl text-xs text-[#0C4D69] focus:outline-none focus:ring-1 focus:ring-[#0C4D69] placeholder-[#0C4D69]/55"
            />
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-[#0C4D69]" />
          </div>

<<<<<<< HEAD
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {filteredServices.length === 0 ? (
              <div className="col-span-1 md:col-span-3 text-center py-6 text-slate-400 text-xs font-mono">
                No matching expertises found for &quot;{searchQuery}&quot;
=======
          {/* Search Result Grid matches "image and description" format exactly! */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {filteredServices.length === 0 ? (
              <div className="col-span-1 md:col-span-3 text-center py-6 text-slate-400 text-xs font-mono">
                No matching expertises found for "{searchQuery}"
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
              </div>
            ) : (
              filteredServices.map((srv) => (
                <div
                  key={srv.id}
                  className="group bg-white border-2 border-[#0C4D69]/20 rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                >
                  <div className="relative overflow-hidden aspect-[16/10] bg-slate-100">
                    <img
                      src={srv.image}
                      alt={srv.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-60" />
                  </div>

                  <div className="p-4 space-y-2 flex-grow">
                    <span className="inline-block text-[8px] font-mono font-bold px-1.5 py-0.5 bg-[#0C4D69]/10 text-[#0C4D69] rounded uppercase">
                      Core Pipeline
                    </span>
                    <h4 className="text-xs font-bold font-sans text-[#0C4D69] group-hover:underline transition-colors line-clamp-1">
                      {srv.title}
                    </h4>
                    <p className="text-[10px] text-[#0C4D69]/80 leading-relaxed line-clamp-3">
                      {srv.shortDesc}
                    </p>
                  </div>

                  <div className="p-4 pt-0">
                    <button
                      onClick={() => handleServiceSelect(srv.route)}
                      className="w-full py-2 bg-white border border-[#0C4D69]/25 hover:bg-[#0C4D69] hover:text-white text-[#0C4D69] rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer"
                    >
                      View Details
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
<<<<<<< HEAD
=======

>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
      </div>
    </div>
  );
}
