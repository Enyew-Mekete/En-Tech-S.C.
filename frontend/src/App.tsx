<<<<<<< HEAD
import { useState, useEffect, lazy, Suspense } from "react";
=======
import { useState, useEffect } from "react";
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomeView from "./components/HomeView";
import AboutView from "./components/AboutView";
import FounderView from "./components/FounderView";
import ServicesViews from "./components/ServicesViews";
import ContactView from "./components/ContactView";
import PrivacyPolicyView from "./components/PrivacyPolicyView";
import VacancyView from "./components/VacancyView";
<<<<<<< HEAD
import NewsView from "./components/NewsView";
import ProjectsView from "./components/ProjectsView";
import AuthView from "./components/AuthView";
import OrderModal from "./components/OrderModal";
import { SiteDataProvider, useSiteData } from "./context/SiteDataContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ServiceDetail } from "./types";

const ThreeDHero = lazy(() => import("./components/ThreeDHero"));
const AdminDashboardView = lazy(() => import("./components/AdminDashboardView"));

const VALID_APP_VIEWS = new Set([
  "home",
  "about-company",
  "about-founder",
  "contact",
  "news",
  "projects",
  "service-web",
  "service-website",
  "service-graphics",
  "service-erp",
  "privacy-policy",
  "vacancy",
  "login",
  "admin",
]);

function getInitialViewFromUrl(): string {
  if (typeof window === "undefined") return "home";
  const param = new URLSearchParams(window.location.search).get("view");
  return param && VALID_APP_VIEWS.has(param) ? param : "home";
}

function AppShell() {
  const { services, theme } = useSiteData();
  const { user } = useAuth();

  const [currentView, setCurrentView] = useState(getInitialViewFromUrl);
=======
import OrderModal from "./components/OrderModal";
import ThreeDHero from "./components/ThreeDHero";
import { SERVICES_DATA } from "./data";
import { ServiceDetail } from "./types";

export default function App() {
  const [currentView, setCurrentView] = useState("home");
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
  const [graphicsSubTab, setGraphicsSubTab] = useState("Logo Design");
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedServiceForOrder, setSelectedServiceForOrder] = useState<ServiceDetail | null>(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme-selection");
    return saved === "dark";
  });
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

<<<<<<< HEAD
  // Apply DB defaultMode only if user hasn't manually chosen one yet
  useEffect(() => {
    const saved = localStorage.getItem("theme-selection");
    if (!saved && theme?.defaultMode) {
      setDarkMode(theme.defaultMode === "dark");
    }
  }, [theme?.defaultMode]);

=======
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

<<<<<<< HEAD
=======
  // Scroll to top automatically on view modifications to simulate page transitions
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
  const handleSetView = (view: string, subTab?: string) => {
    setCurrentView(view);
    if (subTab) {
      setGraphicsSubTab(subTab);
    }
<<<<<<< HEAD
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (view === "home") {
        url.searchParams.delete("view");
      } else {
        url.searchParams.set("view", view);
      }
      window.history.replaceState({}, "", url.toString());
    }
=======
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenOrderModal = (srv?: ServiceDetail) => {
    if (srv) {
      setSelectedServiceForOrder(srv);
    } else {
      setSelectedServiceForOrder(null);
    }
    setIsOrderModalOpen(true);
  };

  const handleCloseOrderModal = () => {
    setIsOrderModalOpen(false);
    setSelectedServiceForOrder(null);
  };

<<<<<<< HEAD
  const isPortalWorkspace = currentView === "admin" && Boolean(user);

=======
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
  return (
    <div
      id="app-root-container"
      className="min-h-screen flex flex-col font-sans transition-colors duration-300 bg-white text-slate-800"
    >
<<<<<<< HEAD
      {!isPortalWorkspace && (
        <Header
          currentView={currentView}
          setView={handleSetView}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onOpenOrderModal={handleOpenOrderModal}
        />
      )}

      <main className="flex-1 relative">
        {currentView === "home" && (
          <Suspense fallback={null}>
            <ThreeDHero currentSlideIndex={currentSlideIndex} />
          </Suspense>
=======
      {/* Dynamic Header */}
      <Header
        currentView={currentView}
        setView={handleSetView}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenOrderModal={handleOpenOrderModal}
      />

      {/* Main Core View Area */}
      <main className="flex-1 relative">
        {/* Renders our interactive, page-scroll responsive 3D Canvas cybernetic particle map inside the home screen */}
        {currentView === "home" && (
          <ThreeDHero currentSlideIndex={currentSlideIndex} />
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
        )}

        <div className="relative z-10">
          {currentView === "home" && (
            <HomeView
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
              currentSlideIndex={currentSlideIndex}
              setCurrentSlideIndex={setCurrentSlideIndex}
            />
          )}

          {currentView === "about-company" && (
            <AboutView setView={handleSetView} />
          )}

          {currentView === "about-founder" && (
            <FounderView onOpenOrderModal={handleOpenOrderModal} />
          )}

<<<<<<< HEAD
          {currentView === "contact" && <ContactView />}

          {currentView === "news" && <NewsView setView={handleSetView} />}

          {currentView === "projects" && (
            <ProjectsView
              darkMode={darkMode}
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
            />
=======
          {currentView === "contact" && (
            <ContactView />
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
          )}

          {currentView === "service-web" && (
            <ServicesViews
              category="web-dev"
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
            />
          )}

          {currentView === "service-website" && (
            <ServicesViews
              category="website-dev"
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
            />
          )}

          {currentView === "service-graphics" && (
            <ServicesViews
              category="graphics"
              initialSubTab={graphicsSubTab}
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
            />
          )}

          {currentView === "service-erp" && (
            <ServicesViews
              category="erp-system"
              setView={handleSetView}
              onOpenOrderModal={handleOpenOrderModal}
            />
          )}

          {currentView === "privacy-policy" && (
            <PrivacyPolicyView setView={handleSetView} />
          )}

<<<<<<< HEAD
          {currentView === "vacancy" && <VacancyView />}

          {currentView === "login" && (
            <AuthView
              onSuccessNavigate={() => handleSetView("admin")}
              setView={handleSetView}
            />
          )}

          {currentView === "admin" &&
            (user ? (
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center bg-slate-50 text-[#0C4D69] text-sm font-bold">
                    Loading En-Tech S.C Portal...
                  </div>
                }
              >
                <AdminDashboardView
                  setView={handleSetView}
                  darkMode={darkMode}
                  setDarkMode={setDarkMode}
                />
              </Suspense>
            ) : (
              <AuthView
                onSuccessNavigate={() => handleSetView("admin")}
                setView={handleSetView}
              />
            ))}
        </div>
      </main>

      {!isPortalWorkspace && (
        <Footer setView={handleSetView} onOpenOrderModal={handleOpenOrderModal} />
      )}

=======
          {currentView === "vacancy" && (
            <VacancyView />
          )}
        </div>
      </main>

      {/* Dynamic Footer */}
      <Footer setView={handleSetView} onOpenOrderModal={handleOpenOrderModal} />

      {/* Shared Order Redirection Modal */}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={handleCloseOrderModal}
        selectedService={selectedServiceForOrder}
<<<<<<< HEAD
        services={services}
=======
        services={SERVICES_DATA}
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
      />
    </div>
  );
}
<<<<<<< HEAD

export default function App() {
  return (
    <SiteDataProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </SiteDataProvider>
  );
}
=======
>>>>>>> 215fe04e4a66fb8965976398dff030f39e3f612b
