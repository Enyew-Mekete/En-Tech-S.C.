import { useState, FormEvent } from "react";
import { Mail, Phone, MapPin, Send, CheckCircle2, Linkedin, MessageSquare, Facebook, Youtube } from "lucide-react";
import { ServiceDetail } from "../types";
import { useAuth } from "../context/AuthContext";
import { useSiteData } from "../context/SiteDataContext";

interface FooterProps {
  setView: (view: string, subTab?: string) => void;
  onOpenOrderModal: (srv?: ServiceDetail) => void;
}

export default function Footer({ setView }: FooterProps) {
  const { user } = useAuth();
  const { theme } = useSiteData();
  const [newsEmail, setNewsEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState("");

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newsEmail.trim();
    if (!cleaned) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setErrorText("Please provide a valid email structure.");
      return;
    }

    setErrorText("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorText(data.error || "Unable to subscribe with this email.");
        return;
      }

      setSubscribed(true);
      setNewsEmail("");
      setTimeout(() => {
        setSubscribed(false);
      }, 5000);
    } catch {
      setErrorText("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer id="main-corporate-footer" className="bg-[#0C4D69] text-white/90 border-t border-white/10 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">

          {/* Column 1 */}
          <div className="space-y-6">
            <button
              onClick={() => setView("home")}
              className="flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
              id="footer-logo-btn"
            >
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white font-black text-[#0C4D69] text-sm shadow-[0_0_10px_rgba(255,255,255,0.25)]">
                ET
              </div>
              <span className="font-bold text-lg text-white font-sans tracking-wide">
                {theme.companyName || "EN-TECH S.C"}
              </span>
            </button>

            <p className="text-xs text-white/80 leading-relaxed font-sans max-w-sm">
              En-Tech S.C is a premier Ethiopian technology and consultative collective focused on custom systems architecture, full-stack web products, robust graphic branding, and executive IT services.
            </p>

            <div className="space-y-2">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-white/60">Corporate Channels</span>
              <div className="flex items-center space-x-3.5" id="footer-social-media-container">
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white/10 hover:bg-blue-600 rounded-full hover:text-white transition-all text-white/80"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href="https://t.me/Paulos_21"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white/10 hover:bg-sky-500 rounded-full hover:text-white transition-all text-white/80"
                  aria-label="Telegram Channel"
                >
                  <MessageSquare className="w-4 h-4" />
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white/10 hover:bg-blue-700 rounded-full hover:text-white transition-all text-white/80"
                  aria-label="Facebook Page"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white/10 hover:bg-red-600 rounded-full hover:text-white transition-all text-white/80"
                  aria-label="YouTube channel"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2 */}
          <div className="space-y-5">
            <h3 className="text-xs font-sans uppercase tracking-widest text-white font-extrabold">Specialized Services</h3>
            <ul className="space-y-3" id="footer-services-links">
              <li>
                <button
                  onClick={() => setView("service-web")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  Web Design & Development
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView("service-website")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  Website Design & Development
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView("service-graphics")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  Graphics Design (All Types)
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView("service-erp")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  ERP System Consulting
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView("projects")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  Delivered Projects
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView("news")}
                  className="text-xs text-white/80 hover:text-cyan-300 tracking-wide block hover:translate-x-1 transition-transform cursor-pointer text-left"
                >
                  News & Announcements
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3 */}
          <div className="space-y-5">
            <h3 className="text-xs font-sans uppercase tracking-widest text-white font-extrabold">Contact Info</h3>
            <ul className="space-y-4 text-xs text-white/80" id="footer-contact-details">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-white font-bold font-mono tracking-wider">{theme.supportPhone || "+251-943-305937"}</span>
                  <span className="block text-[10px] text-white/60">Business Correspondence</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-white font-semibold truncate font-mono">{theme.supportEmail || "enyewmekete65@gmail.com"}</span>
                  <span className="block text-[10px] text-white/60">Direct Founder Inbox</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-white font-medium">{theme.headquarters || "Addis Ababa, Ethiopia"}</span>
                  <span className="block text-[10px] text-white/60">Headquarters Hub</span>
                </div>
              </li>
              <li className="border-t border-white/10 pt-3 flex flex-wrap gap-3">
                <button
                  onClick={() => setView("privacy-policy")}
                  className="text-[11px] text-white/60 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  onClick={() => setView("contact")}
                  className="text-[11px] text-white/60 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Get Support
                </button>
                <button
                  onClick={() => setView(user ? "admin" : "login")}
                  className="text-[11px] text-cyan-300 hover:underline font-bold transition-colors cursor-pointer"
                >
                  {user ? "Admin Dashboard" : "Staff Portal"}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter Subscription (Once-per-email persisted in DB) */}
          <div className="space-y-5">
            <h3 className="text-xs font-sans uppercase tracking-widest text-white font-extrabold">Newsletter</h3>
            <p className="text-xs text-white/80 leading-relaxed font-sans">
              Subscribe to stay updated with product updates, corporate figures, and technology insights from En-Tech S.C.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2" id="footer-newsletter-form">
              <div className="relative">
                <input
                  type="email"
                  placeholder="Enter email address"
                  value={newsEmail}
                  onChange={(e) => {
                    setNewsEmail(e.target.value);
                    if (errorText) setErrorText("");
                  }}
                  disabled={subscribed || submitting}
                  className="w-full px-4 py-2.5 pr-12 bg-white/10 border border-white/20 rounded-xl text-xs text-white placeholder-white/50 focus:outline-none focus:ring-1 focus:ring-cyan-300 focus:border-cyan-300 transition-colors"
                  id="newsletter-email-input"
                  required
                />
                <button
                  type="submit"
                  disabled={subscribed || submitting}
                  className="absolute right-1 top-1 p-2 bg-white hover:bg-slate-100 disabled:bg-emerald-500 text-[#0C4D69] font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  id="newsletter-submit-btn"
                  aria-label="Subscribe"
                >
                  {subscribed ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </div>

              {errorText && (
                <p className="text-[10px] text-red-300 px-1 font-semibold" id="newsletter-error-message">
                  {errorText}
                </p>
              )}

              {subscribed && (
                <p className="text-[10px] text-emerald-300 px-1 font-semibold" id="newsletter-success-message">
                  ✓ Successfully subscribed! Thank you.
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/10 text-center flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60 font-sans">
          <p id="footer-copyright-text">
            &copy; {currentYear} En-Tech S.C Technology Company. All Rights Reserved.
          </p>
          <p id="footer-credit-text">
            Designed & Engineered by <span className="text-white hover:text-cyan-300 font-bold cursor-pointer transition-colors" onClick={() => setView("about-founder")}>Enyew.M</span> - Founder and CEO
          </p>
        </div>
      </div>
    </footer>
  );
}
