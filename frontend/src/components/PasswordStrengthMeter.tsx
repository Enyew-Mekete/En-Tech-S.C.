import { CheckCircle2, Circle } from "lucide-react";

export function evaluatePasswordRules(password: string) {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const score = [minLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  const valid = score === 5;

  let label = "Enter password";
  let barColor = "bg-slate-300";
  if (password.length > 0) {
    if (score <= 2) {
      label = "Weak";
      barColor = "bg-red-500";
    } else if (score === 3) {
      label = "Fair";
      barColor = "bg-amber-500";
    } else if (score === 4) {
      label = "Good";
      barColor = "bg-sky-500";
    } else {
      label = "Strong (All 5 Rules Met)";
      barColor = "bg-emerald-500";
    }
  }

  return { minLength, hasUpper, hasLower, hasNumber, hasSpecial, score, valid, label, barColor };
}

export default function PasswordStrengthMeter({ password }: { password: string }) {
  const check = evaluatePasswordRules(password);
  const rules = [
    { ok: check.minLength, text: "At least 8 characters" },
    { ok: check.hasUpper, text: "At least one Capital letter (A-Z)" },
    { ok: check.hasLower, text: "At least one small letter (a-z)" },
    { ok: check.hasNumber, text: "At least one number (0-9)" },
    { ok: check.hasSpecial, text: "At least one special character (!@#$%&*?)" },
  ];

  return (
    <div className="p-3.5 rounded-xl border border-[#0C4D69]/20 bg-[#0C4D69]/5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-[#0C4D69] uppercase tracking-wider text-[10px]">
          Password Strength
        </span>
        <span
          className={`font-bold text-[11px] ${
            check.valid ? "text-emerald-600" : password ? "text-[#0C4D69]" : "text-slate-400"
          }`}
        >
          {check.label}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              check.score >= idx ? check.barColor : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      {/* 5 Rules Checklist */}
      <ul className="space-y-1 pt-1">
        {rules.map((r, i) => (
          <li
            key={i}
            className={`flex items-center gap-2 text-[11px] font-medium ${
              r.ok ? "text-emerald-600 font-bold" : "text-slate-600"
            }`}
          >
            {r.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            <span>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
