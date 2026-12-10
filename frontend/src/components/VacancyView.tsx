import { useState, ChangeEvent, FormEvent } from "react";
import { Search, FileText, Calendar, MapPin, Briefcase, Clock, Award, DollarSign, CheckCircle2, FileCheck, Landmark, Copy, Check, ArrowLeft, Globe, Building2, Upload, X, Mail, Phone, User, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { useSiteData } from "../context/SiteDataContext";
import { VacancyItem } from "../types";

const FALLBACK_VACANCIES: VacancyItem[] = [
  {
    id: "past-1",
    title: "Junior Full Stack Developer",
    vacancyNumber: "EN-TE/EXT/0007/2026",
    postedDate: "2026-04-02T13:56:02.285Z",
    vacancyType: "past",
    status: "Submitted",
    applyIn: "In Person",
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
  },
  {
    id: "past-2",
    title: "Junior Business Analyst",
    vacancyNumber: "EN-TE/EXT/0008/2026",
    postedDate: "2026-04-02T14:15:22.112Z",
    vacancyType: "past",
    status: "Submitted",
    applyIn: "In Person",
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
  },
];

function formatVacancyDate(value?: string): string {
  if (!value) return "Not specified";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [year, month, day] = value.trim().split("-").map(Number);
    const dt = new Date(Date.UTC(year, month - 1, day));
    return dt.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  return value;
}

export default function VacancyView() {
  const { vacancies } = useSiteData();
  const sourceVacancies = vacancies.length > 0 ? vacancies : FALLBACK_VACANCIES;

  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedJob, setSelectedJob] = useState<VacancyItem | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  const [applyingJob, setApplyingJob] = useState<VacancyItem | null>(null);
  const [appForm, setAppForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    agreedTerms: false,
    cvFilename: "",
    cvDataUrl: "",
    cvSize: 0,
  });
  const [appSubmitting, setAppSubmitting] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [appSuccessId, setAppSuccessId] = useState<string | null>(null);

  const tabs = ["All", "New Vacancy", "Past Vacancy"];

  const isOnlineVacancy = (job: VacancyItem) =>
    (job.applyIn || "Online") === "Online" && job.vacancyType !== "past";

  const openApplyModal = (job: VacancyItem) => {
    setApplyingJob(job);
    setAppForm({
      fullName: "",
      email: "",
      phone: "",
      agreedTerms: false,
      cvFilename: "",
      cvDataUrl: "",
      cvSize: 0,
    });
    setAppError(null);
    setAppSuccessId(null);
  };

  const handleCvChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["pdf", "doc", "docx"].includes(ext)) {
      setAppError("CV must be a PDF, DOC, or DOCX file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAppError("CV file size must not exceed 5 MB.");
      return;
    }
    setAppError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        setAppError("Could not read CV file.");
        return;
      }
      setAppForm((prev) => ({
        ...prev,
        cvFilename: file.name,
        cvDataUrl: result,
        cvSize: file.size,
      }));
    };
    reader.onerror = () => setAppError("Failed to read CV file.");
    reader.readAsDataURL(file);
  };

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    if (!appForm.fullName.trim() || appForm.fullName.trim().length < 2) {
      setAppError("Please enter your Full Name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(appForm.email.trim())) {
      setAppError("Please enter a valid Email address.");
      return;
    }
    if (!appForm.phone.trim() || appForm.phone.trim().length < 7) {
      setAppError("Please enter a valid Phone Number.");
      return;
    }
    if (!appForm.cvDataUrl || !appForm.cvFilename) {
      setAppError("Please upload your CV (PDF, DOC, or DOCX).");
      return;
    }
    if (!appForm.agreedTerms) {
      setAppError("You must agree to the Terms & Conditions to submit.");
      return;
    }

    setAppSubmitting(true);
    setAppError(null);
    try {
      const res = await fetch(`/api/vacancies/${encodeURIComponent(applyingJob.id)}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: appForm.fullName.trim(),
          email: appForm.email.trim(),
          phone: appForm.phone.trim(),
          cvDataUrl: appForm.cvDataUrl,
          cvFilename: appForm.cvFilename,
          agreedTerms: appForm.agreedTerms,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAppError(json.error || "Unable to submit application.");
        return;
      }
      setAppSuccessId(json.application?.id || "SUBMITTED");
    } catch {
      setAppError("Network error while submitting application. Please try again.");
    } finally {
      setAppSubmitting(false);
    }
  };

  const filteredJobs = sourceVacancies.filter((job) => {
    const type = job.vacancyType || "past";
    if (activeTab === "New Vacancy" && type !== "new") return false;
    if (activeTab === "Past Vacancy" && type !== "past") return false;
    const matchesSearch =
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.education.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.vacancyNumber.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const copyJobDetailsText = (job: VacancyItem) => {
    const copyText = `${job.title}
Application ID: ${job.applicationId}
Vacancy Number: ${job.vacancyNumber}
Apply In: ${job.applyIn || "Online"}
Salary: ${job.salary}
Start Date: ${formatVacancyDate(job.startDate)}
End Date: ${formatVacancyDate(job.endDate)}
Education: ${job.education}
Experience: ${job.experience}
Roles & Responsibilities: ${job.rolesAndResp}
Job Purpose: ${job.jobPurpose}`;

    navigator.clipboard
      .writeText(copyText)
      .then(() => {
        setCopiedNotification(job.title);
        setTimeout(() => setCopiedNotification(null), 3000);
      })
      .catch((err) => {
        console.error("Failed to copy text: ", err);
      });
  };

  const handleViewDetail = (job: VacancyItem) => {
    copyJobDetailsText(job);
    setSelectedJob(job);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pageBg = "bg-white";
  const pageText = "text-[#0C4D69]";
  const borderTheme = "border-[#0C4D69]/20";
  const cardBorderAndBg = "bg-white border-2 border-[#0C4D69]/20 rounded-2xl p-6 sm:p-8 shadow-[0_4px_30px_rgba(12,77,105,0.03)]";

  return (
    <div id="vacancy-view-container" className={`${pageBg} ${pageText} min-h-screen flex flex-col font-sans transition-colors duration-300 relative pb-20`}>
      <div id="vacancy-banner-gradient" className={`w-full py-12 px-6 sm:px-12 md:px-24 flex items-center border-b ${borderTheme} bg-[#0C4D69]/5`}>
        <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#0C4D69] font-extrabold block">career options</span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0C4D69] mt-1">
              {selectedJob ? "Vacancy Details" : "Career Centre"}
            </h1>
            <p className="text-xs text-[#0C4D69]/70 mt-1">
              {selectedJob ? `${selectedJob.title} Description` : "Explore current and past vacancy opportunities"}
            </p>
          </div>
          {selectedJob && (
            <button
              onClick={() => setSelectedJob(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold border-2 border-[#0C4D69] text-[#0C4D69] hover:bg-[#0C4D69]/5 bg-white transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Vacancies
            </button>
          )}
        </div>
      </div>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col">
        {selectedJob ? (
          <div id="vacancy-full-detail-screen" className="space-y-8 max-w-5xl mx-auto w-full">
            <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-dashed ${borderTheme}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-black text-[#0C4D69]">{selectedJob.title}</h2>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded border-2 border-[#0C4D69]/30 bg-white text-[#0C4D69]">
                    {selectedJob.vacancyNumber}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#0C4D69]/80 pt-1">
                  <span className="flex items-center gap-1 font-bold">
                    <Landmark className="w-3.5 h-3.5" />
                    {selectedJob.positions}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-bold">
                    <MapPin className="w-3.5 h-3.5" />
                    {selectedJob.placeOfWork}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#0C4D69] text-white text-[10px] font-black uppercase tracking-wider">
                    <FileCheck className="w-3 h-3" />
                    {selectedJob.status}
                  </span>
                  <span>•</span>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${
                    (selectedJob.applyIn || "Online") === "Online"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                      : "bg-amber-50 text-amber-800 border-amber-300"
                  }`}>
                    {(selectedJob.applyIn || "Online") === "Online" ? <Globe className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                    Apply In: {selectedJob.applyIn || "Online"}
                  </span>
                </div>
                {selectedJob.applyInstructions && (
                  <p className="text-xs text-[#0C4D69]/80 font-medium pt-1">
                    {selectedJob.applyInstructions}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isOnlineVacancy(selectedJob) && (
                  <button
                    onClick={() => openApplyModal(selectedJob)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                  >
                    <Globe className="w-4 h-4" />
                    Apply Online
                  </button>
                )}
                <button
                  onClick={() => copyJobDetailsText(selectedJob)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-[#0C4D69] bg-[#0C4D69] text-white hover:bg-[#083447]"
                >
                  <Copy className="w-4 h-4" />
                  Copy Details Text
                </button>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-[#0C4D69] bg-white text-[#0C4D69] hover:bg-[#0C4D69]/5"
                >
                  Close Detail
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <div className={`${cardBorderAndBg} space-y-4`}>
                  <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-1.5 text-[#0C4D69] border-b border-[#0C4D69]/20 pb-2">
                    <Clock className="w-4 h-4" />
                    Application Timeline
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border-2 border-[#0C4D69]/20 bg-[#0C4D69]/5 space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="p-1 rounded-full shrink-0 text-[#0C4D69]">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-[#0C4D69]">Posted / Applied</p>
                          <p className="text-[11px] font-bold text-[#0C4D69]/80 mt-0.5">{selectedJob.appliedDate}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 pt-2 border-t border-[#0C4D69]/25">
                        <div className="p-1 rounded-full shrink-0 text-[#0C4D69]">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-[#0C4D69]">Status</p>
                          <p className="text-[11px] font-bold text-[#0C4D69]/80 mt-0.5">{selectedJob.status}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 flex flex-col justify-between">
                      <div className="p-4 rounded-xl bg-[#0C4D69] text-white border-2 border-[#0C4D69] shadow-md">
                        <span className="block text-[10px] font-black uppercase tracking-wider text-cyan-300">Application ID</span>
                        <span className="block font-mono text-xs font-black mt-1 break-all">{selectedJob.applicationId}</span>
                      </div>

                      <div className="p-4 rounded-xl bg-[#0C4D69] text-white border-2 border-[#0C4D69] shadow-md">
                        <span className="block text-[10px] font-black uppercase tracking-wider text-cyan-300">Vacancy Number</span>
                        <span className="block font-mono text-xs font-black mt-1">{selectedJob.vacancyNumber}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`${cardBorderAndBg} space-y-6`}>
                  <h3 className="text-sm font-black uppercase tracking-widest border-b border-[#0C4D69]/20 pb-2">
                    Job Specifications
                  </h3>

                  <div className="space-y-6 text-[#0C4D69]">
                    <div className="flex items-start gap-3">
                      <DollarSign className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px]">Salary Details</span>
                        <span className="font-bold mt-0.5 block text-lg">{selectedJob.salary}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px]">Start Date</span>
                        <span className="font-bold mt-0.5 block">{formatVacancyDate(selectedJob.startDate)}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px] text-red-600">End Date</span>
                        <span className="font-black mt-0.5 block text-red-600">{formatVacancyDate(selectedJob.endDate)}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Award className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px]">Education Requirements</span>
                        <p className="leading-relaxed font-bold mt-0.5 text-justify">{selectedJob.education}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Briefcase className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px]">Required Experience</span>
                        <span className="font-bold mt-0.5 block">{selectedJob.experience}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <FileText className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                      <div className="text-xs">
                        <span className="block opacity-65 font-black uppercase tracking-wider text-[9px]">Key Roles & Responsibilities</span>
                        <p className="leading-relaxed font-bold mt-0.5 text-justify">{selectedJob.rolesAndResp}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-[#0C4D69] text-white border-2 border-[#0C4D69] shadow-lg space-y-4 h-full flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest border-b border-white/20 pb-2 text-cyan-300">
                      Job Purpose
                    </h3>
                    <p className="text-xs leading-relaxed text-justify font-bold mt-3 text-blue-50">
                      {selectedJob.jobPurpose}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-dashed border-white/20 opacity-80 text-[10px] font-mono leading-relaxed text-blue-200">
                    Please keep the Application ID and Vacancy Number noted down for further assessments.
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className={`border-b ${borderTheme} py-2 mb-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center space-x-2 text-xs text-[#0C4D69]">
                  <span className="font-black uppercase tracking-wider opacity-70">Filter:</span>
                  <div className="flex items-center space-x-4">
                    {tabs.map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`transition-all font-black cursor-pointer py-1 border-b-2 ${
                          activeTab === tab ? "text-[#0C4D69] border-[#0C4D69]" : "opacity-60 hover:opacity-100 border-transparent"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 rounded text-xs bg-white text-[#0C4D69] border-2 border-[#0C4D69]/35 focus:outline-none focus:ring-1 focus:ring-[#0C4D69] placeholder-[#0C4D69]/60"
                  />
                  <Search className="absolute right-3 top-2.5 w-3.5 h-3.5 opacity-60 text-[#0C4D69]" />
                </div>
              </div>
            </div>

            {activeTab === "New Vacancy" && filteredJobs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-24 text-center space-y-4">
                <div className="p-4 rounded-full border-2 border-[#0C4D69]/30 text-[#0C4D69] animate-pulse bg-[#0C4D69]/5">
                  <Briefcase className="w-10 h-10" />
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight max-w-2xl text-[#0C4D69]">
                  No New or current Vacancy is available.
                </h2>
                <p className="text-sm opacity-80 max-w-md mx-auto leading-relaxed text-[#0C4D69]">
                  En-Tech S.C is currently fully staffed. Please check back later or browse Past Vacancies.
                </p>
              </div>
            ) : (
              <div className="space-y-6 w-full max-w-5xl mx-auto">
                <div className={`flex items-center justify-between border-b ${borderTheme} pb-4`}>
                  <h2 className="text-xl font-black text-[#0C4D69]">{activeTab} Listings</h2>
                  <span className="text-xs font-mono font-bold text-[#0C4D69]/80">Showing {filteredJobs.length} positions</span>
                </div>

                {filteredJobs.length === 0 ? (
                  <div className="text-center py-12 text-sm opacity-60 text-[#0C4D69]">
                    No vacancies match your search parameters.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {filteredJobs.map((job) => (
                      <div
                        key={job.id}
                        className="bg-white border-2 border-[#0C4D69] rounded-2xl p-6 sm:p-8 shadow-[0_4px_35px_rgba(12,77,105,0.06)] space-y-4 transition-all hover:shadow-[0_4px_35px_rgba(12,77,105,0.12)] relative"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xl font-black text-[#0C4D69]">{job.title}</h3>
                            <span className="text-[10px] px-2.5 py-0.5 rounded border-2 border-[#0C4D69]/30 bg-[#0C4D69]/5 text-[#0C4D69] font-mono font-black">
                              {job.vacancyNumber}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {isOnlineVacancy(job) && (
                              <button
                                onClick={() => openApplyModal(job)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                              >
                                <Globe className="w-3.5 h-3.5" />
                                Apply Online
                              </button>
                            )}
                            <button
                              onClick={() => copyJobDetailsText(job)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-[#0C4D69] bg-white text-[#0C4D69] hover:bg-[#0C4D69]/5"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </button>
                            <button
                              onClick={() => handleViewDetail(job)}
                              className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer border-2 border-[#0C4D69] bg-[#0C4D69] text-white hover:bg-[#083447]"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              View Detail
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#0C4D69]/80 font-semibold">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#0C4D69]" />
                            {job.postedDate}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0C4D69] text-white font-black text-[9px] uppercase tracking-wider">
                            <FileCheck className="w-3.5 h-3.5" />
                            {job.status}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-black text-[10px] uppercase tracking-wider border ${
                            (job.applyIn || "Online") === "Online"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : "bg-amber-50 text-amber-800 border-amber-300"
                          }`}>
                            {(job.applyIn || "Online") === "Online" ? <Globe className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                            Apply In: {job.applyIn || "Online"}
                          </span>
                        </div>

                        {job.applyInstructions && (
                          <div className="text-xs px-3.5 py-2 rounded-lg bg-slate-50 border border-[#0C4D69]/15 text-[#0C4D69]/85 font-medium flex items-center justify-between gap-3 flex-wrap">
                            <span>{job.applyInstructions}</span>
                            {isOnlineVacancy(job) && (
                              <button
                                onClick={() => openApplyModal(job)}
                                className="text-emerald-700 font-black underline hover:text-emerald-800 cursor-pointer shrink-0"
                              >
                                Open Online Application Form
                              </button>
                            )}
                          </div>
                        )}

                        <div className="flex items-start gap-2.5 text-xs leading-relaxed p-4 rounded-xl border border-[#0C4D69]/25 bg-[#0C4D69]/5 text-[#0C4D69]">
                          <Award className="w-4 h-4 shrink-0 mt-0.5 text-[#0C4D69]" />
                          <span className="font-medium text-justify">{job.education}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0C4D69]/5 border border-[#0C4D69]/15 text-[#0C4D69]">
                            <Calendar className="w-3.5 h-3.5 shrink-0 text-[#0C4D69]" />
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider opacity-70 mr-1.5">Start Date:</span>
                              <span className="font-bold">{formatVacancyDate(job.startDate)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700">
                            <Calendar className="w-3.5 h-3.5 shrink-0 text-red-600" />
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider opacity-80 mr-1.5">End Date:</span>
                              <span className="font-bold">{formatVacancyDate(job.endDate)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3.5 border-t border-[#0C4D69]/20 text-xs text-[#0C4D69]">
                          <div>
                            <span className="block opacity-60 font-black uppercase tracking-wider text-[9px]">Experience:</span>
                            <span className="font-black mt-1 block">{job.experience}</span>
                          </div>
                          <div>
                            <span className="block opacity-60 font-black uppercase tracking-wider text-[9px]">Place of Work:</span>
                            <span className="font-black mt-1 block">{job.placeOfWork}</span>
                          </div>
                          <div>
                            <span className="block opacity-60 font-black uppercase tracking-wider text-[9px]">Salary:</span>
                            <span className="font-black mt-1 block text-sm">{job.salary}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {applyingJob && (
        <div className="fixed inset-0 z-[1500] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white border-2 border-[#0C4D69] shadow-2xl overflow-hidden text-[#0C4D69]">
            <div className="px-6 py-4 bg-[#0C4D69] text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                  Online Career Application
                </p>
                <h3 className="text-lg font-black leading-tight">{applyingJob.title}</h3>
                <p className="text-xs text-blue-100 font-mono">{applyingJob.vacancyNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
                aria-label="Close application modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {appSuccessId ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h4 className="text-2xl font-black text-emerald-700">
                  Application Submitted Successfully!
                </h4>
                <p className="text-sm text-[#0C4D69]/85 leading-relaxed">
                  Thank you, <span className="font-bold">{appForm.fullName}</span>. Your application and CV for{" "}
                  <span className="font-bold">{applyingJob.title}</span> have been received by En-Tech S.C HR.
                </p>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#0C4D69]/20 text-xs font-mono">
                  Reference ID: <span className="font-black text-[#0C4D69]">{appSuccessId}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="px-6 py-2.5 rounded-lg bg-[#0C4D69] text-white text-xs font-black hover:bg-[#083447] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
                {appError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{appError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-[#0C4D69]/60" />
                    <input
                      type="text"
                      required
                      value={appForm.fullName}
                      onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })}
                      placeholder="e.g. Abebe Kebede"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border-2 border-[#0C4D69]/25 focus:border-[#0C4D69] focus:outline-none text-sm font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3 top-2.5 text-[#0C4D69]/60" />
                      <input
                        type="email"
                        required
                        value={appForm.email}
                        onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2 rounded-lg border-2 border-[#0C4D69]/25 focus:border-[#0C4D69] focus:outline-none text-sm font-medium"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-2.5 text-[#0C4D69]/60" />
                      <input
                        type="tel"
                        required
                        value={appForm.phone}
                        onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                        placeholder="+251911223344"
                        className="w-full pl-9 pr-3 py-2 rounded-lg border-2 border-[#0C4D69]/25 focus:border-[#0C4D69] focus:outline-none text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Upload CV (PDF, DOC, or DOCX • Max 5 MB) *
                  </label>
                  <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-[#0C4D69]/35 bg-[#0C4D69]/5 hover:bg-[#0C4D69]/10 transition cursor-pointer text-center">
                    <Upload className="w-6 h-6 text-[#0C4D69]" />
                    <span className="text-xs font-bold">
                      {appForm.cvFilename ? appForm.cvFilename : "Click to select your CV file"}
                    </span>
                    {appForm.cvSize > 0 && (
                      <span className="text-[11px] font-mono text-emerald-700 font-bold">
                        {(appForm.cvSize / 1024).toFixed(1)} KB attached
                      </span>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleCvChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-[#0C4D69]/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appForm.agreedTerms}
                    onChange={(e) => setAppForm({ ...appForm, agreedTerms: e.target.checked })}
                    className="mt-0.5 w-4 h-4 accent-[#0C4D69] cursor-pointer"
                  />
                  <span className="text-xs leading-relaxed text-[#0C4D69]/85">
                    <strong className="font-black inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Agree to Terms & Conditions *
                    </strong>{" "}
                    — I confirm that all provided information and my CV are accurate, and I consent to En-Tech S.C processing my application for recruitment evaluation.
                  </span>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setApplyingJob(null)}
                    className="px-4 py-2.5 rounded-lg border-2 border-[#0C4D69]/30 text-xs font-black hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={appSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black cursor-pointer"
                  >
                    {appSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {appSubmitting ? "Submitting..." : "Submit Application"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {copiedNotification && (
        <div
          id="toast-copied-notification"
          className="fixed bottom-8 right-8 flex items-center gap-2.5 px-5 py-3 rounded-xl shadow-2xl z-[2000] border border-white/20 bg-[#0C4D69] text-white font-sans"
        >
          <Check className="w-4 h-4 text-cyan-300" />
          <span className="text-xs font-bold">Vacancy Details Copied to Clipboard!</span>
        </div>
      )}
    </div>
  );
}
