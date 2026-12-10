import { useState, FormEvent } from "react";
import {
  ShieldCheck,
  Lock,
  User,
  Mail,
  Phone,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import PasswordStrengthMeter, { evaluatePasswordRules } from "./PasswordStrengthMeter";

interface AuthViewProps {
  onSuccessNavigate: () => void;
  setView: (view: string) => void;
}

type Step = "login" | "otp" | "force_change" | "forgot" | "success";

export default function AuthView({ onSuccessNavigate, setView }: AuthViewProps) {
  const { needsInitialSetup, smtpConfigured, setAuthenticatedSession, refreshAuthStatus } = useAuth();

  const [step, setStep] = useState<Step>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Initial Super Admin Bootstrap state
  const [setupName, setSetupName] = useState("");
  const [setupUsername, setSetupUsername] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPhone, setSetupPhone] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupOtpEnabled, setSetupOtpEnabled] = useState(false);

  // Login state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // OTP state
  const [challengeId, setChallengeId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otpInput, setOtpInput] = useState("");

  // Force Password Change state
  const [changeToken, setChangeToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Forgot Password state
  const [forgotIdentifier, setForgotIdentifier] = useState("");

  // Success display state
  const [successDetails, setSuccessDetails] = useState("");
  const [emailWarning, setEmailWarning] = useState("");

  const handleBootstrapAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const pw = evaluatePasswordRules(setupPassword);
    if (!pw.valid) {
      setError("Please satisfy all 5 password strength rules.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/bootstrap-admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({
          fullName: setupName,
          username: setupUsername,
          email: setupEmail,
          phone: setupPhone,
          password: setupPassword,
          otpEnabled: setupOtpEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create Super Admin.");
        return;
      }
      setAuthenticatedSession(data.token, data.user);
      await refreshAuthStatus();
      setSuccessDetails("Super Admin account created and login successful!");
      setStep("success");
    } catch {
      setError("Network error while creating Super Admin.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setEmailWarning("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }

      if (data.status === "OTP_REQUIRED") {
        setChallengeId(data.challengeId);
        setMaskedEmail(data.maskedEmail);
        setMaskedPhone(data.maskedPhone);
        setInfoMessage(data.message);
        if (data.emailDelivered === false) {
          setEmailWarning(
            data.emailError
              ? `Live email delivery failed (${data.emailError}). Please check SMTP_PASS in Secrets.`
              : "Live email was NOT sent because SMTP_PASS (Gmail App Password) is missing from Secrets."
          );
        }
        setOtpInput("");
        setStep("otp");
        return;
      }

      if (data.status === "FORCE_PASSWORD_CHANGE") {
        setChangeToken(data.changeToken);
        setInfoMessage(data.message);
        setNewPassword("");
        setConfirmPassword("");
        setStep("force_change");
        return;
      }

      if (data.status === "SUCCESS") {
        setAuthenticatedSession(data.token, data.user);
        setSuccessDetails(`Login successful! Welcome, ${data.user.fullName} (${data.user.roleName}).`);
        setStep("success");
      }
    } catch {
      setError("Network error during login.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ challengeId, otp: otpInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP.");
        return;
      }

      if (data.status === "FORCE_PASSWORD_CHANGE") {
        setChangeToken(data.changeToken);
        setInfoMessage(data.message);
        setNewPassword("");
        setConfirmPassword("");
        setStep("force_change");
        return;
      }

      if (data.status === "SUCCESS") {
        setAuthenticatedSession(data.token, data.user);
        setSuccessDetails(`OTP verified! Login successful — Welcome, ${data.user.fullName}.`);
        setStep("success");
      }
    } catch {
      setError("Failed to verify OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setInfoMessage("");
    setEmailWarning("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ challengeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not resend OTP.");
        return;
      }
      setChallengeId(data.challengeId);
      setInfoMessage(data.message);
      if (data.emailDelivered === false) {
        setEmailWarning(
          data.emailError
            ? `Live email delivery failed (${data.emailError}). Please check SMTP_PASS in Secrets.`
            : "Live email was NOT sent because SMTP_PASS (Gmail App Password) is missing from Secrets."
        );
      }
    } catch {
      setError("Network error while resending OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleForcePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const rules = evaluatePasswordRules(newPassword);
    if (!rules.valid) {
      setError("Please satisfy all 5 password strength rules.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          Authorization: `Bearer ${changeToken}`,
        },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
        return;
      }
      setAuthenticatedSession(data.token, data.user);
      setSuccessDetails(`Password updated & Login successful! Welcome, ${data.user.fullName}.`);
      setStep("success");
    } catch {
      setError("Network error updating password.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setEmailWarning("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ identifier: forgotIdentifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
        return;
      }
      setInfoMessage(data.message);
      if (data.emailDelivered === false) {
        setEmailWarning(
          data.emailError
            ? `Email dispatch failed (${data.emailError}). Contact your Super Admin for a manual reset.`
            : "SMTP_PASS is not configured for live email yet. Contact your Super Admin for a manual reset."
        );
      }
      setStep("login");
    } catch {
      setError("Network error during password reset.");
    } finally {
      setLoading(false);
    }
  };

  // --- Initial First-Run Super Admin Setup ---
  if (needsInitialSetup && step !== "success") {
    return (
      <div className="min-h-[80vh] py-16 px-4 bg-white text-[#0C4D69] flex items-center justify-center">
        <div className="w-full max-w-lg bg-white border-2 border-[#0C4D69] rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-[#0C4D69] text-white p-6 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300 font-bold">
              First-Run Portal Initialization
            </span>
            <h1 className="text-2xl font-black">Create Super Admin Account</h1>
            <p className="text-xs text-white/80">
              Initialize the primary administrator account to manage En-Tech S.C users, roles, content, news, and theme.
            </p>
          </div>

          <form onSubmit={handleBootstrapAdmin} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-black uppercase mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="Mr. Enyew Mekete"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase mb-1">Username *</label>
                <input
                  type="text"
                  required
                  value={setupUsername}
                  onChange={(e) => setSetupUsername(e.target.value)}
                  placeholder="enyew_admin"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-black uppercase mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="enyewmekete65@gmail.com"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase mb-1">Ethiopian Phone *</label>
                <input
                  type="tel"
                  required
                  value={setupPhone}
                  onChange={(e) => setSetupPhone(e.target.value)}
                  placeholder="+251943305937"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase mb-1">Strong Password *</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Minimum 8 chars, mixed rules"
                  className="w-full px-3.5 py-2.5 pr-10 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0C4D69]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-2.5 text-[#0C4D69]/60 hover:text-[#0C4D69] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <PasswordStrengthMeter password={setupPassword} />

            <label className="flex items-center justify-between p-3 rounded-xl border border-[#0C4D69]/20 bg-[#0C4D69]/5 cursor-pointer">
              <div>
                <span className="block text-xs font-bold">Enable Login OTP (Email & SMS)</span>
                <span className="block text-[10px] text-slate-500">
                  {smtpConfigured
                    ? "SMTP is configured — OTP will be sent to your email."
                    : "Optional: toggle ON once SMTP/SMS credentials are configured."}
                </span>
              </div>
              <input
                type="checkbox"
                checked={setupOtpEnabled}
                onChange={(e) => setSetupOtpEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#0C4D69]"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all disabled:opacity-60"
            >
              {loading ? "Initializing..." : "Create Super Admin & Enter Portal"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] py-16 px-4 bg-white text-[#0C4D69] flex items-center justify-center">
      <div className="w-full max-w-md bg-white border-2 border-[#0C4D69] rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-[#0C4D69] text-white p-6 space-y-1">
          <div className="flex items-center gap-2 text-cyan-300 text-[10px] font-mono uppercase tracking-widest font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>En-Tech S.C Administration Portal</span>
          </div>
          <h1 className="text-2xl font-black">
            {step === "login" && "Staff & Admin Sign In"}
            {step === "otp" && "Two-Factor OTP Verification"}
            {step === "force_change" && "Change Default Password"}
            {step === "forgot" && "Reset Account Password"}
            {step === "success" && "Authentication Complete"}
          </h1>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-[#0C4D69] text-xs font-semibold flex items-start gap-2">
              <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {emailWarning && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{emailWarning}</span>
            </div>
          )}

          {step === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase mb-1">Username or Email</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username or email"
                    className="w-full pl-9 pr-4 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-bold focus:outline-none focus:border-[#0C4D69]"
                  />
                  <User className="w-4 h-4 text-[#0C4D69]/60 absolute left-3 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-bold focus:outline-none focus:border-[#0C4D69]"
                  />
                  <Lock className="w-4 h-4 text-[#0C4D69]/60 absolute left-3 top-2.5" />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-2.5 text-[#0C4D69]/60 hover:text-[#0C4D69] cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setInfoMessage("");
                    setStep("forgot");
                  }}
                  className="text-xs font-bold text-[#0C4D69] hover:underline cursor-pointer"
                >
                  Forgot / Reset Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
              >
                <span>{loading ? "Verifying..." : "Sign In"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#0C4D69]/5 border border-[#0C4D69]/20 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-bold">
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email: {maskedEmail}</span>
                </div>
                <div className="flex items-center gap-2 font-bold">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone SMS: {maskedPhone}</span>
                </div>
                {!smtpConfigured && (
                  <p className="text-[11px] text-amber-700 pt-1">
                    Note: Configure SMTP credentials in environment secrets for live inbox delivery; preview dispatches are logged on the server.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Enter 6-Digit OTP</label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="w-full pl-9 pr-4 py-3 border-2 border-[#0C4D69]/30 rounded-xl text-center tracking-[0.4em] font-mono text-base font-black focus:outline-none focus:border-[#0C4D69]"
                  />
                  <KeyRound className="w-4 h-4 text-[#0C4D69]/60 absolute left-3 top-3.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otpInput.length < 6}
                className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all disabled:opacity-60"
              >
                {loading ? "Verifying OTP..." : "Verify OTP & Login"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="inline-flex items-center gap-1 font-bold text-[#0C4D69] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("login");
                    setError("");
                  }}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {step === "force_change" && (
            <form onSubmit={handleForcePasswordChange} className="space-y-4">
              <p className="text-xs text-[#0C4D69]/80 font-medium leading-relaxed">
                For security, you must replace your temporary default password with a personal strong password meeting all 5 rules below.
              </p>

              <div>
                <label className="block text-xs font-black uppercase mb-1">New Strong Password *</label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3.5 py-2.5 pr-10 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-bold focus:outline-none focus:border-[#0C4D69]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-2.5 text-[#0C4D69]/60 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <PasswordStrengthMeter password={newPassword} />

              <div>
                <label className="block text-xs font-black uppercase mb-1">Confirm New Password *</label>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-bold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !evaluatePasswordRules(newPassword).valid}
                className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? "Saving New Password..." : "Update Password & Complete Login"}
              </button>
            </form>
          )}

          {step === "forgot" && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-xs text-[#0C4D69]/80 leading-relaxed">
                Enter your username or email. The system will generate a 7-character mixed temporary password (capital, small, number, special character) and send it to your registered email and Ethiopian phone SMS.
              </p>

              <div>
                <label className="block text-xs font-black uppercase mb-1">Username or Email</label>
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="username or user@example.com"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0C4D69]/20 rounded-xl text-xs font-bold focus:outline-none focus:border-[#0C4D69]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all disabled:opacity-60"
              >
                {loading ? "Generating Temporary Password..." : "Reset Password & Send via Email/SMS"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("login");
                  setError("");
                }}
                className="w-full text-center text-xs font-bold text-slate-500 hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {step === "success" && (
            <div className="py-4 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center border-2 border-emerald-400">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-emerald-700">Login Successful!</h2>
                <p className="text-xs font-semibold text-[#0C4D69]/85 leading-relaxed">
                  {successDetails}
                </p>
              </div>
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={onSuccessNavigate}
                  className="w-full py-3 bg-[#0C4D69] hover:bg-[#083447] text-white font-extrabold rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all"
                >
                  Open Management Dashboard
                </button>
                <button
                  onClick={() => setView("home")}
                  className="w-full py-2.5 border-2 border-[#0C4D69] text-[#0C4D69] font-bold rounded-xl text-xs uppercase tracking-wider cursor-pointer hover:bg-[#0C4D69]/5"
                >
                  Return to Website Home
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
