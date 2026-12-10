import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Menu, X, ChevronRight, Server, Phone, Users, ShieldAlert, ChevronDown, Shield, Sun, Moon } from "lucide-react";
import { IMAGE_CONFIG } from "../imageConfig";
import { ServiceDetail } from "../types";
import { useSiteData } from "../context/SiteDataContext";
import { useAuth } from "../context/AuthContext";

interface HeaderProps {
  currentView: string;
  setView: (view: string, subTab?: string) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  onOpenOrderModal: (srv?: ServiceDetail) => void;
}

const CustomDropdownCaret = ({ isOpen }: { isOpen: boolean; active?: boolean }) => (
  <svg
    viewBox="0 0 100 80"
    className={`w-3.5 h-3 transition-transform duration-200 inline-block ml-1.5 shrink-0 ${isOpen ? "rotate-180" : ""}`}
  >
    <polygon
      points="10,15 90,15 50,75"
      fill="#e6f1f5"
      stroke="#0C4D69"
      strokeWidth="16"
      strokeLinejoin="round"
    />
  </svg>
);

export default function Header({ currentView, setView, darkMode, setDarkMode, onOpenOrderModal }: HeaderProps) {
  const { services, management, news, deliveredProjects, theme } = useSiteData();
  const { user } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(true);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(true);
  const [mobileCareersOpen, setMobileCareersOpen] = useState(true);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [graphicsSubMenuOpen, setGraphicsSubMenuOpen] = useState(false);
  const [vacancyDropdownOpen, setVacancyDropdownOpen] = useState(false);

  // Search Engine state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ type: string; title: string; route: string; subTab?: string; desc: string }[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const aboutRef = useRef<HTMLDivElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);
  const vacancyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (aboutRef.current && !aboutRef.current.contains(target)) {
        setAboutDropdownOpen(false);
      }
      if (servicesRef.current && !servicesRef.current.contains(target)) {
        setServicesDropdownOpen(false);
        setGraphicsSubMenuOpen(false);
      }
      if (vacancyRef.current && !vacancyRef.current.contains(target)) {
        setVacancyDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const query = searchQuery.toLowerCase();
    const results: typeof searchResults = [];

    if ("home".includes(query) || "main page".includes(query)) {
      results.push({ type: "Page", title: "Home Dashboard", route: "home", desc: "En-Tech S.C home and main metrics" });
    }
    if ("about content sc company mission vision values".split(" ").some((w) => query.includes(w))) {
      results.push({ type: "Page", title: "About En-Tech S.C", route: "about-company", desc: "Corporate vision & core values" });
    }
    if ("founder executive principal enyew mekete ceo".split(" ").some((w) => query.includes(w))) {
      results.push({ type: "Page", title: "About The Founder & CEO", route: "about-founder", desc: "Mr. Enyew Mekete's statements" });
    }
    if ("contact map headquarters phone location support message email".split(" ").some((w) => query.includes(w))) {
      results.push({ type: "Page", title: "Contact & Location", route: "contact", desc: "Send direct correspondence" });
    }
    if ("news announcements articles updates press".split(" ").some((w) => query.includes(w))) {
      results.push({ type: "Page", title: "News & Announcements", route: "news", desc: "Latest En-Tech S.C updates" });
    }
    if ("projects portfolio delivered erp logo thumbnail banner menu".split(" ").some((w) => query.includes(w))) {
      results.push({ type: "Page", title: "Delivered Projects Portfolio", route: "projects", desc: "Completed client deployments across all categories" });
    }

    services.forEach((srv) => {
      if (
        srv.title.toLowerCase().includes(query) ||
        (srv.shortDesc || "").toLowerCase().includes(query)
      ) {
        let r = "service-web";
        let sub: string | undefined;
        if (srv.category === "website-dev") r = "service-website";
        if (srv.category === "erp-system") r = "service-erp";
        if (srv.category === "graphics") {
          r = "service-graphics";
          sub = srv.subCategory;
        }

        results.push({
          type: "Expertise",
          title: srv.title,
          route: r,
          subTab: sub,
          desc: srv.shortDesc || "",
        });
      }
    });

    management.forEach((member) => {
      if (member.name.toLowerCase().includes(query) || member.role.toLowerCase().includes(query)) {
        results.push({
          type: "Team Member",
          title: member.name,
          route: "about-company",
          desc: member.role,
        });
      }
    });

    news.forEach((n) => {
      if (n.title.toLowerCase().includes(query) || n.summary.toLowerCase().includes(query)) {
        results.push({
          type: "News",
          title: n.title,
          route: "news",
          desc: n.summary,
        });
      }
    });

    deliveredProjects.forEach((p) => {
      if (
        p.projectTitle.toLowerCase().includes(query) ||
        p.companyName.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.subCategory || "").toLowerCase().includes(query)
      ) {
        results.push({
          type: "Project",
          title: `${p.projectTitle} — ${p.companyName}`,
          route: "projects",
          desc: `${p.category}${p.subCategory ? ` · ${p.subCategory}` : ""}`,
        });
      }
    });

    setSearchResults(results.slice(0, 6));
  }, [searchQuery, services, management, news, deliveredProjects]);

  const toggleTheme = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    localStorage.setItem("theme-selection", newVal ? "dark" : "light");
    if (newVal) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleSearchResultClick = (result: any) => {
    setView(result.route, result.subTab);
    setSearchQuery("");
    setSearchFocused(false);
    setMobileMenuOpen(false);
  };

  return (
    <header id="main-navigation-header" className="sticky top-0 z-40 w-full bg-[#0C4D69]/95 backdrop-blur-md border-b border-white/10 shadow-lg select-none text-white transition-all duration-300">
      <div className="w-full max-w-[98%] mx-auto px-1 md:px-2">
        <div className="flex items-center justify-between h-20">

          {/* Left Corner: Interactive Flexible Logo */}
          <div className="flex-shrink-0 flex items-center">
            <button
              onClick={() => setView("home")}
              className="flex items-center gap-3 group focus:outline-none cursor-pointer"
              id="header-logo-container-btn"
            >
              {IMAGE_CONFIG.logoSVGAlternative ? (
                <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-500 shadow-[0_0_12px_rgba(34,211,238,0.25)] group-hover:rotate-6 transition-transform duration-300">
                  <span className="text-slate-950 font-black text-xl tracking-tight">ET</span>
                </div>
              ) : (
                <img
                  src={IMAGE_CONFIG.logoDark}
                  alt="En-Tech S.C Logo"
                  className="w-10 h-10 object-contain rounded-lg shadow-[0_0_12px_rgba(34,211,238,0.2)]"
                />
              )}
              <div className="text-left">
                <span className="block font-bold text-lg tracking-wider text-white select-none">
                  {theme.companyName || "EN-TECH S.C"}
                </span>
                <span className="block text-[9px] text-[#22d3ee]/80 uppercase tracking-widest font-mono">
                  {theme.tagline || "Partnering for Excellence"}
                </span>
              </div>
            </button>
          </div>

          {/* Right Grouped Navigation and Actions Container */}
          <div className="flex items-center space-x-3 ml-auto">

            {/* Center-Right Desk Menu */}
            <nav className="hidden lg:flex items-center space-x-1" aria-label="Main navigation">
              <button
                onClick={() => {
                  setView("home");
                  setAboutDropdownOpen(false);
                  setServicesDropdownOpen(false);
                  setVacancyDropdownOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  currentView === "home" ? "bg-white/10 text-cyan-400 font-bold border-b border-cyan-400/30" : "hover:bg-white/5 text-slate-100 hover:text-white"
                }`}
                id="nav-link-home"
              >
                Home
              </button>

              {/* About Dropdown */}
              <div ref={aboutRef} className="relative">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setAboutDropdownOpen(!aboutDropdownOpen);
                    setServicesDropdownOpen(false);
                    setVacancyDropdownOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    aboutDropdownOpen || currentView.startsWith("about") ? "bg-white/10 text-cyan-400 font-bold" : "hover:bg-white/5 text-slate-100"
                  }`}
                  id="nav-dropdown-about-trigger"
                >
                  About
                  <CustomDropdownCaret isOpen={aboutDropdownOpen} active={currentView.startsWith("about")} />
                </button>

                {aboutDropdownOpen && (
                  <div
                    id="about-menu-dropdown"
                    className="absolute left-0 mt-1 w-52 bg-[#0C4D69]/95 backdrop-blur-md border border-white/15 rounded-xl shadow-2xl py-2 z-50"
                  >
                    <button
                      onClick={() => { setView("about-company"); setAboutDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                      id="nav-sub-about-company"
                    >
                      En-Tech S.C
                    </button>
                    <button
                      onClick={() => { setView("about-founder"); setAboutDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                      id="nav-sub-about-founder"
                    >
                      The Founder
                    </button>
                  </div>
                )}
              </div>

              {/* Services Dropdown */}
              <div ref={servicesRef} className="relative">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setServicesDropdownOpen(!servicesDropdownOpen);
                    setAboutDropdownOpen(false);
                    setVacancyDropdownOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    servicesDropdownOpen || currentView.startsWith("service") ? "bg-white/10 text-cyan-400 font-bold" : "hover:bg-white/5 text-slate-100"
                  }`}
                  id="nav-dropdown-services-trigger"
                >
                  Services
                  <CustomDropdownCaret isOpen={servicesDropdownOpen} active={currentView.startsWith("service")} />
                </button>

                {servicesDropdownOpen && (
                  <div
                    id="services-menu-dropdown"
                    className="absolute left-0 mt-1 w-64 bg-[#0C4D69]/95 backdrop-blur-md border border-white/15 rounded-xl shadow-2xl py-2 z-50"
                  >
                    <button
                      onClick={() => { setView("service-web"); setServicesDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                    >
                      1. Web Design & Development
                    </button>
                    <button
                      onClick={() => { setView("service-website"); setServicesDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                    >
                      2. Website Design & Development
                    </button>

                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          setGraphicsSubMenuOpen(!graphicsSubMenuOpen);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <span>3. Graphics Design</span>
                        <ChevronRight className={`w-4 h-4 text-blue-300 transition-transform ${graphicsSubMenuOpen ? "rotate-90" : ""}`} />
                      </button>

                      {graphicsSubMenuOpen && (
                        <div className="absolute left-full top-0 mt-0 ml-1 w-52 bg-[#0C4D69]/95 backdrop-blur-md border border-white/15 rounded-xl shadow-2xl py-2">
                          <button
                            onClick={() => {
                              setView("service-graphics", "Logo Design");
                              setServicesDropdownOpen(false);
                              setGraphicsSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                          >
                            Logo Design
                          </button>
                          <button
                            onClick={() => {
                              setView("service-graphics", "Banner Design");
                              setServicesDropdownOpen(false);
                              setGraphicsSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                          >
                            Banner Design
                          </button>
                          <button
                            onClick={() => {
                              setView("service-graphics", "YouTube Thumbnail");
                              setServicesDropdownOpen(false);
                              setGraphicsSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                          >
                            YouTube Thumbnail
                          </button>
                          <button
                            onClick={() => {
                              setView("service-graphics", "Menu Design");
                              setServicesDropdownOpen(false);
                              setGraphicsSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                          >
                            Menu Design
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => { setView("service-erp"); setServicesDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                    >
                      4. ERP System
                    </button>
                  </div>
                )}
              </div>

              {/* Projects */}
              <button
                onClick={() => {
                  setView("projects");
                  setAboutDropdownOpen(false);
                  setServicesDropdownOpen(false);
                  setVacancyDropdownOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  currentView === "projects" ? "bg-white/10 text-cyan-400 font-bold border-b border-cyan-400/30" : "hover:bg-white/5 text-slate-100 hover:text-white"
                }`}
                id="nav-link-projects"
              >
                Projects
              </button>

              {/* News */}
              <button
                onClick={() => {
                  setView("news");
                  setAboutDropdownOpen(false);
                  setServicesDropdownOpen(false);
                  setVacancyDropdownOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  currentView === "news" ? "bg-white/10 text-cyan-400 font-bold border-b border-cyan-400/30" : "hover:bg-white/5 text-slate-100 hover:text-white"
                }`}
                id="nav-link-news"
              >
                News
              </button>

              {/* Contact */}
              <button
                onClick={() => {
                  setView("contact");
                  setAboutDropdownOpen(false);
                  setServicesDropdownOpen(false);
                  setVacancyDropdownOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  currentView === "contact" ? "bg-white/10 text-cyan-400 font-bold border-b border-cyan-400/30" : "hover:bg-white/5 text-slate-100 hover:text-white"
                }`}
                id="nav-link-contact"
              >
                Contact
              </button>

              {/* Vacancy Dropdown */}
              <div ref={vacancyRef} className="relative">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setVacancyDropdownOpen(!vacancyDropdownOpen);
                    setAboutDropdownOpen(false);
                    setServicesDropdownOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    vacancyDropdownOpen || currentView === "vacancy" ? "bg-white/10 text-cyan-400 font-bold" : "hover:bg-white/5 text-slate-100"
                  }`}
                  id="nav-dropdown-vacancy-trigger"
                >
                  Vacancy
                  <CustomDropdownCaret isOpen={vacancyDropdownOpen} active={currentView === "vacancy"} />
                </button>

                {vacancyDropdownOpen && (
                  <div
                    id="vacancy-menu-dropdown"
                    className="absolute left-0 mt-1 w-48 bg-[#0C4D69]/95 backdrop-blur-md border border-white/15 rounded-xl shadow-2xl py-2 z-50"
                  >
                    <button
                      onClick={() => { setView("vacancy"); setVacancyDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                      id="nav-sub-vacancy-new"
                    >
                      <span>Vacancy Board</span>
                    </button>
                  </div>
                )}
              </div>
            </nav>

            {/* Right Corner Buttons */}
            <div className="flex items-center space-x-2.5">
              {/* Search Engine Input Container */}
              <div ref={searchRef} className="relative hidden xl:block">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Query services / news..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    className="w-44 pl-9 pr-4 py-2 bg-[#041154]/40 border border-white/10 rounded-full text-xs text-white placeholder-blue-300 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:w-56 transition-all duration-300"
                    id="desktop-search-input"
                  />
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-blue-300 pointer-events-none" />
                </div>

                {searchFocused && resultsForQuery(searchResults, searchQuery, handleSearchResultClick)}
              </div>

              {/* Order CTA */}
              <button
                onClick={() => onOpenOrderModal()}
                className="hidden sm:inline-block px-4 py-2 bg-white hover:bg-[#e6f1f5] text-[#0C4D69] font-black rounded-lg text-xs tracking-wider uppercase transition-all shadow-md cursor-pointer"
                id="nav-cta-order-now"
              >
                Order Now
              </button>

              {/* Portal / Login Button */}
              <button
                onClick={() => setView(user ? "admin" : "login")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-lg text-xs transition-all cursor-pointer"
                id="nav-portal-btn"
              >
                <Shield className="w-3.5 h-3.5 text-cyan-300" />
                <span>{user ? "Dashboard" : "Portal"}</span>
              </button>

              {/* Single-Click Light / Dark Mode Icon Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className={`hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-all cursor-pointer ${
                  darkMode
                    ? "bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm hover:bg-cyan-300"
                    : "bg-white text-[#0C4D69] border-white/80 shadow-sm hover:bg-[#e6f1f5]"
                }`}
                aria-label={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                title={darkMode ? "Dark Mode (click for Light)" : "Light Mode (click for Dark)"}
                id="theme-single-toggle-btn"
              >
                {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              {/* Mobile Menu Icon Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-100 hover:text-white rounded-xl hover:bg-white/5 cursor-pointer"
                aria-label="Toggle navigation"
                id="mobile-drawer-hamburger"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- Mobile Menu Drawer Panel --- */}
      {mobileMenuOpen && (
        <div id="mobile-navigation-drawer" className="lg:hidden border-t border-white/10 bg-[#0C4D69]/95 backdrop-blur-md px-4 pt-4 pb-6 space-y-4 select-none">
          <div className="relative">
            <input
              type="text"
              placeholder="Search services, team, news..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              className="w-full px-10 py-2.5 bg-[#041154]/40 border border-white/10 rounded-xl text-sm placeholder-blue-300 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              id="mobile-search-input"
            />
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-blue-300" />
            {searchQuery && (
              <div className="mt-2 bg-[#041154] border border-white/10 rounded-xl p-2 space-y-1">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-slate-400 p-2 text-center">No results match "{searchQuery}"</p>
                ) : (
                  searchResults.map((res, i) => (
                    <button
                      key={i}
                      onClick={() => handleSearchResultClick(res)}
                      className="w-full text-left p-2 hover:bg-white/5 rounded-lg flex items-center justify-between text-xs text-white"
                    >
                      <div>
                        <div className="font-bold flex items-center gap-1.5">
                          <span className="bg-cyan-400 text-[#041154] font-mono scale-90 px-1.5 rounded uppercase font-bold text-[8px]">
                            {res.type}
                          </span>
                          {res.title}
                        </div>
                        <div className="text-[10px] text-slate-300 line-clamp-1">{res.desc}</div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => { setView("home"); setMobileMenuOpen(false); }}
              className={`w-full text-left px-4 py-3 rounded-lg text-sm font-semibold ${currentView === "home" ? "bg-white/10 text-cyan-400 font-bold" : "text-slate-100"}`}
            >
              Home
            </button>

            <div className="space-y-1 pl-4 pt-1 border-l-2 border-white/10">
              <button
                onClick={() => setMobileAboutOpen(!mobileAboutOpen)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-[10px] uppercase font-mono tracking-widest text-[#22d3ee]"
              >
                <span>About Section</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${mobileAboutOpen ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {mobileAboutOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    <button
                      onClick={() => { setView("about-company"); setMobileMenuOpen(false); }}
                      className="w-full text-left px-2 py-2 rounded-lg text-xs block text-slate-300"
                    >
                      - En-Tech S.C
                    </button>
                    <button
                      onClick={() => { setView("about-founder"); setMobileMenuOpen(false); }}
                      className="w-full text-left px-2 py-2 rounded-lg text-xs block text-slate-300"
                    >
                      - Mr. Enyew Mekete (Founder)
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-1 pl-4 pt-2 border-l-2 border-white/10">
              <button
                onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-[10px] uppercase font-mono tracking-widest text-[#22d3ee]"
              >
                <span>Services Channels</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${mobileServicesOpen ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {mobileServicesOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {[
                      { view: "service-web", label: "1. Web Design & Development" },
                      { view: "service-website", label: "2. Website Design & Development" },
                      { view: "service-graphics", label: "3. Graphics Design" },
                      { view: "service-erp", label: "4. ERP System" },
                    ].map((srv) => (
                      <button
                        key={srv.view}
                        onClick={() => { setView(srv.view); setMobileMenuOpen(false); }}
                        className="w-full text-left px-2 py-2 rounded-lg text-xs block text-slate-300"
                      >
                        {srv.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => { setView("projects"); setMobileMenuOpen(false); }}
              className="w-full text-left px-4 py-3 rounded-lg text-sm font-semibold block text-slate-100"
            >
              Delivered Projects
            </button>

            <button
              onClick={() => { setView("news"); setMobileMenuOpen(false); }}
              className="w-full text-left px-4 py-3 rounded-lg text-sm font-semibold block text-slate-100"
            >
              News & Updates
            </button>

            <button
              onClick={() => { setView("contact"); setMobileMenuOpen(false); }}
              className="w-full text-left px-4 py-3 rounded-lg text-sm font-semibold block text-slate-100"
            >
              Contact Us
            </button>

            <div className="space-y-1 pl-4 pt-2 border-l-2 border-white/10">
              <button
                onClick={() => setMobileCareersOpen(!mobileCareersOpen)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-[10px] uppercase font-mono tracking-widest text-[#22d3ee]"
              >
                <span>Career Channels</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${mobileCareersOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileCareersOpen && (
                <button
                  onClick={() => { setView("vacancy"); setMobileMenuOpen(false); }}
                  className="w-full text-left px-2 py-2 rounded-lg text-xs block text-slate-300"
                >
                  - Vacancy Board
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-xs font-bold text-white">Theme Mode</span>
            <button
              type="button"
              onClick={toggleTheme}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-all cursor-pointer ${
                darkMode
                  ? "bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm"
                  : "bg-white text-[#0C4D69] border-white/80 shadow-sm"
              }`}
              aria-label={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={darkMode ? "Dark Mode (click for Light)" : "Light Mode (click for Dark)"}
            >
              {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => { onOpenOrderModal(); setMobileMenuOpen(false); }}
              className="py-3 bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-bold rounded-xl text-center text-xs"
            >
              ORDER NOW
            </button>
            <button
              onClick={() => { setView(user ? "admin" : "login"); setMobileMenuOpen(false); }}
              className="py-3 bg-white/10 border border-white/20 text-white font-bold rounded-xl text-center text-xs"
            >
              {user ? "DASHBOARD" : "ADMIN PORTAL"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

function resultsForQuery(
  searchResults: any[],
  searchQuery: string,
  handleSearchResultClick: (res: any) => void
) {
  if (!searchQuery.trim()) return null;
  return (
    <div
      id="search-overlay-float"
      className="absolute right-0 mt-2 w-72 bg-[#0C4D69]/95 backdrop-blur-md border border-white/15 rounded-xl shadow-2xl py-2 z-50 text-white"
    >
      <div className="px-3 py-1.5 border-b border-white/10 mb-1 flex items-center justify-between">
        <span className="text-[10px] text-[#22d3ee] uppercase font-mono tracking-widest">Search Engine Results</span>
        <span className="text-[9px] bg-[#041154] text-cyan-300 px-1.5 py-0.5 rounded-full font-mono border border-cyan-400/20">{searchResults.length} found</span>
      </div>
      {searchResults.length === 0 ? (
        <div className="px-4 py-3 text-xs text-slate-400 text-center flex flex-col items-center gap-1">
          <ShieldAlert className="w-5 h-5 text-cyan-400" />
          <span>No matches for "{searchQuery}"</span>
        </div>
      ) : (
        <div className="space-y-0.5 max-h-64 overflow-y-auto">
          {searchResults.map((result, i) => (
            <button
              key={i}
              onClick={() => handleSearchResultClick(result)}
              className="w-full text-left px-3 py-2 text-xs hover:bg-white/10 transition-colors flex items-start gap-2 border-b border-blue-950/20 last:border-0 cursor-pointer"
            >
              {result.type === "Page" ? (
                <Server className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              ) : result.type === "Team Member" ? (
                <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="block font-bold text-slate-100 truncate">{result.title}</span>
                <span className="block text-[10px] text-blue-200 line-clamp-1">{result.desc}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
