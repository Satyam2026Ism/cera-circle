"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Link2,
  Lock,
  Mail,
  Mic,
  Phone,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Users,
  Wand2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { CeraSignatureEmblem, CeraWordmark } from "@/components/brand/CeraIcons";
import { VoiceRecorderWidget } from "@/components/cera/VoiceRecorderWidget";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import { SkillAutocomplete } from "@/components/ui/SkillAutocomplete";
import {
  CeraAiGeneratedBadge,
  FileUploadButton,
  GlowCard,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
  ToggleSwitch,
} from "@/components/ui/Primitives";
import { LAUNCH_INDUSTRIES, ONBOARDING_GOALS } from "@/lib/constants";
import {
  getRecommendedToolkitAgents,
  matchCircleDiscovery,
} from "@/lib/circle-matching";
import type { PersonalOnboardingSynthesis } from "@/lib/ai/gemini";

export function AuthView({
  onSuccessPath = "/",
  initialError = null,
}: {
  onSuccessPath?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signupChannel, setSignupChannel] = useState<"mobile" | "email">("email");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpNote, setOtpNote] = useState<string | null>(null);
  const [demoOtpCode, setDemoOtpCode] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);

  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function handleSendOtp() {
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid Email Address to receive your 6-digit verification OTP.");
      return;
    }
    setOtpBusy(true);
    try {
      const res = await fetch("/api/v1/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_otp",
          mode: signupChannel,
          email: email.trim(),
          phone: phone.trim(),
          name: name.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not send verification OTP.");
        return;
      }
      setOtpSent(true);
      setOtpNote(json.note || "OTP generated.");
      setDemoOtpCode(json.demoPreviewCode || null);
      if (json.demoPreviewCode) {
        setOtpDigits(String(json.demoPreviewCode).slice(0, 6).split(""));
      }
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyOtp() {
    const code = otpDigits.join("").trim();
    if (code.length < 4) {
      setError("Enter the 6-digit OTP code.");
      return;
    }
    setOtpBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_otp",
          mode: signupChannel,
          email: email.trim(),
          phone: phone.trim(),
          code,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Verification code did not match.");
        return;
      }
      setOtpVerified(true);
      setOtpNote("Account Verified! Continue below to launch your Personal Setup.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!agreedTerms && mode === "signup") {
      setError("Please accept the terms and privacy notice to continue.");
      return;
    }

    setLoading(true);
    try {
      if (needs2FA) {
        const res = await authClient.twoFactor.verifyTotp({
          code: totpCode.trim(),
        });
        if (res.error) {
          setError(res.error.message || "Invalid verification code");
          setLoading(false);
          return;
        }
        router.push(onSuccessPath);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        // Auto-verify OTP if entered cleanly before submitting
        const code = otpDigits.join("").trim();
        if (otpSent && !otpVerified && code.length === 6) {
          await fetch("/api/v1/auth/otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "verify_otp",
              mode: signupChannel,
              email: email.trim(),
              phone: phone.trim(),
              code,
            }),
          }).catch(() => null);
        }

        const res = await authClient.signUp.email({
          name: name.trim() || email.split("@")[0],
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Could not create account");
          setLoading(false);
          return;
        }

        // Persist phone number / OTP verified flag cleanly if provided
        if (phone.trim()) {
          await fetch("/api/v1/me/onboarding", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: phone.trim() }),
          }).catch(() => null);
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password");
          setLoading(false);
          return;
        }
        const payload = res.data as { twoFactorRedirect?: boolean } | null;
        if (payload?.twoFactorRedirect) {
          setNeeds2FA(true);
          setLoading(false);
          return;
        }
      }

      router.push(onSuccessPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: onSuccessPath,
        errorCallbackURL: "/login",
      });
      if (res?.error) {
        setError(res.error.message || "Google sign-in failed");
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-32 -right-32 w-80 h-80 rounded-full bg-[#FF6B00]/15 blur-[100px]" />
      <div className="pointer-events-none fixed -bottom-32 -left-32 w-80 h-80 rounded-full bg-[#FF6B00]/10 blur-[100px]" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="flex flex-col items-center text-center gap-3">
          <CeraSignatureEmblem size={64} glow />
          <CeraWordmark />
          <p className="text-xs text-[var(--cera-text-muted)] max-w-xs">
            User decides WHAT. CERA Circle enables HOW. Plan &amp; Execute, Coordinate &amp;
            Collaborate, Track &amp; Improve.
          </p>
        </div>

        <GlowCard glow className="p-6 space-y-4">
          {!needs2FA ? (
            <>
              <div className="grid grid-cols-2 rounded-full bg-[var(--cera-nested-bg)] p-1 border border-[var(--cera-border)]">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                    mode === "signin"
                      ? "cera-btn-orange text-white"
                      : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                    mode === "signup"
                      ? "cera-btn-orange text-white"
                      : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/60 py-2.5 px-4 text-sm font-semibold text-[var(--cera-text)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
                Continue with Google
              </button>

              {error && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 leading-relaxed">
                  {error}
                </p>
              )}

              <div className="relative flex items-center justify-center">
                <span className="h-px w-full bg-[var(--cera-border)]" />
                <span className="bg-[var(--cera-surface)] px-3 text-[11px] text-[var(--cera-text-muted)] uppercase tracking-wider whitespace-nowrap shrink-0">
                  or {mode === "signup" ? "verify & register" : "email"}
                </span>
                <span className="h-px w-full bg-[var(--cera-border)]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === "signup" && (
                  <>
                    {/* Mobile | Email OTP Toggle matching Individual V01 */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSignupChannel("mobile")}
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                          signupChannel === "mobile"
                            ? "border-[#FF6B00] bg-[#FF6B00]/15 text-[var(--cera-text)]"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                        Mobile + Email
                      </button>
                      <button
                        type="button"
                        onClick={() => setSignupChannel("email")}
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                          signupChannel === "email"
                            ? "border-[#FF6B00] bg-[#FF6B00]/15 text-[var(--cera-text)]"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                        Email OTP
                      </button>
                    </div>

                    {signupChannel === "mobile" && (
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                          Mobile Number
                        </span>
                        <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 focus-within:border-[#FF6B00]">
                          <Phone className="w-4 h-4 text-[var(--cera-text-muted)]" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
                          />
                        </div>
                      </label>
                    )}

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                        Full Name
                      </span>
                      <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 focus-within:border-[#FF6B00]">
                        <User className="w-4 h-4 text-[var(--cera-text-muted)]" />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Arjun Mehta"
                          className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
                        />
                      </div>
                    </label>
                  </>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                    Email Address
                  </span>
                  <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 focus-within:border-[#FF6B00]">
                    <Mail className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setOtpVerified(false);
                      }}
                      placeholder="you@company.com"
                      className="flex-1 bg-transparent text-sm text-[var(--cera-text)] outline-none py-0.5"
                    />
                    {mode === "signup" && (
                      <button
                        type="button"
                        disabled={otpBusy}
                        onClick={handleSendOtp}
                        className="rounded-lg bg-[#FF6B00]/15 border border-[#FF6B00]/45 px-2.5 py-1 text-[11px] font-bold text-[var(--cera-orange-text)] cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {otpBusy ? "..." : otpSent ? "Resend" : "Send OTP"}
                      </button>
                    )}
                  </div>
                </label>

                {mode === "signup" && otpSent && (
                  <div className="rounded-xl border border-[#FF6B00]/40 bg-[var(--cera-nested-bg)] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold">
                        {otpVerified ? "Account Verified!" : "OTP Verification (6-Digit)"}
                      </span>
                      {demoOtpCode && !otpVerified && (
                        <StatusBadge label={`Preview: ${demoOtpCode}`} tone="amber" />
                      )}
                      {otpVerified && <StatusBadge label="Verified" tone="green" />}
                    </div>

                    {!otpVerified && (
                      <div className="flex items-center gap-1.5">
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => {
                              const v = e.target.value.replace(/\D/g, "").slice(-1);
                              setOtpDigits((prev) =>
                                prev.map((x, i) => (i === idx ? v : x))
                              );
                            }}
                            className="w-9 h-10 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] text-center text-sm font-bold text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                          />
                        ))}
                        <OutlineButton
                          glow
                          disabled={otpBusy}
                          onClick={handleVerifyOtp}
                          className="ml-auto px-3 py-2 text-[11px]"
                        >
                          Verify
                        </OutlineButton>
                      </div>
                    )}

                    {otpNote && (
                      <p className="text-[10px] text-[var(--cera-text-muted)]">{otpNote}</p>
                    )}
                  </div>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                    Password
                  </span>
                  <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 focus-within:border-[#FF6B00]">
                    <Lock className="w-4 h-4 text-[var(--cera-text-muted)]" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
                    />
                  </div>
                </label>

                {mode === "signup" && (
                  <label className="flex items-start gap-2.5 text-xs text-[var(--cera-text-muted)] pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#FF6B00]"
                    />
                    <span>
                      I accept CERA Circle&apos;s Terms of Service and Privacy Notice.
                      Personal and business workspaces remain strictly isolated.
                    </span>
                  </label>
                )}

                <OrangeButton
                  type="submit"
                  loading={loading}
                  className="w-full py-3"
                >
                  {mode === "signup" ? "Create Account & Continue" : "Sign In"}
                  <ArrowRight className="w-4 h-4" />
                </OrangeButton>
              </form>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#FF6B00]/15 text-[var(--cera-orange-text)]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--cera-text)]">
                    Two-Factor Verification
                  </h3>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    Enter the 6-digit code from your authenticator app.
                  </p>
                </div>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="000000"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-4 py-3 text-center text-lg tracking-[0.4em] text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              />

              {error && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <OutlineButton
                  onClick={() => {
                    setNeeds2FA(false);
                    setError(null);
                  }}
                  className="flex-1"
                >
                  Back
                </OutlineButton>
                <OrangeButton type="submit" loading={loading} className="flex-1">
                  Verify
                </OrangeButton>
              </div>
            </form>
          )}
        </GlowCard>
      </div>
    </div>
  );
}

const PROFESSIONAL_ROLES = [
  "Business Owner",
  "Employee",
  "Freelancer",
  "Independent Professional",
  "Student / Aspiring Professional",
  "Multiple Roles",
] as const;

export function OnboardingWizard({
  initialName,
  onComplete,
}: {
  initialName: string;
  onComplete: () => Promise<void> | void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([
    "Events & Experiences",
  ]);
  const [roles, setRoles] = useState<string[]>(["Independent Professional"]);
  const [fullName, setFullName] = useState(initialName);
  const [location, setLocation] = useState("");

  // Step 2: Introduce Yourself (Voice / Text / Files / Links)
  const [introMode, setIntroMode] = useState<"chat" | "voice" | "files">("chat");
  const [introNotes, setIntroNotes] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{ name: string; storageKey: string; mimeType: string; bucketType: "private" | "public" }>
  >([]);
  const [analyzedBadge, setAnalyzedBadge] = useState<string | null>(null);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [linkTitle, setLinkTitle] = useState("Portfolio / Behance");
  const [linkUrl, setLinkUrl] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState<Array<{ title: string; url: string }>>([]);

  // Step 3: DNA & Clarifications
  const [synthesizing, setSynthesizing] = useState(false);
  const [profession, setProfession] = useState("");
  const [bio, setBio] = useState("");
  const [availabilityLabel, setAvailabilityLabel] = useState("Project-based (~25 hrs/week)");
  const [pricingModel, setPricingModel] = useState("Per Project");
  const [workingStyle, setWorkingStyle] = useState("Focused & Outcome-driven");
  const [goalsTags, setGoalsTags] = useState<string[]>([
    "get_work_done",
    "offer_services",
  ]);
  const [goalsFocus, setGoalsFocus] = useState(
    "Grow my portfolio, get more high-quality projects, and collaborate with great teams"
  );
  const [skillsList, setSkillsList] = useState<
    Array<{ name: string; proficiency: "expert" | "advanced" | "intermediate" }>
  >([
    { name: "Project Strategy", proficiency: "expert" },
    { name: "Creative Direction", proficiency: "advanced" },
  ]);
  const [newSkillText, setNewSkillText] = useState("");
  const [dnaBullets, setDnaBullets] = useState<string[]>([]);

  // Step 4: Circle + AI Toolkit
  const [connectedKeys, setConnectedKeys] = useState<Set<string>>(new Set());
  const [selectedAgents, setSelectedAgents] = useState<string[]>([
    "Creative Assistant",
    "Task Planner",
  ]);

  // Step 5: Review & Customize Ecosystem Toggles
  const [ecosystemPrefs, setEcosystemPrefs] = useState<Record<string, boolean>>({
    skills: true,
    communities: true,
    toolkit: true,
    workspace: true,
  });
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [aiGeneratedFields, setAiGeneratedFields] = useState(false);

  function clampWords(raw: string, maxLen: number): string {
    const clean = raw.trim();
    if (clean.length <= maxLen) return clean;
    const cut = clean.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > Math.floor(maxLen * 0.5) ? cut.slice(0, lastSpace) : cut).trim();
  }

  function toggleItem(list: string[], val: string, setter: (v: string[]) => void) {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  }

  async function runPersonalSynthesis() {
    setSynthesisError(null);
    setAnalyzedBadge(null);
    if (!introNotes.trim() && uploadedFiles.length === 0 && portfolioLinks.length === 0) {
      setProfession(roles[0] || "Independent Professional");
      setBio(
        `Working across ${selectedIndustries.join(", ")} with focused execution on CERA Circle.`
      );
      setStep(3);
      return;
    }

    setSynthesizing(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "personal_setup_synthesize",
          name: fullName.trim() || initialName,
          industries: selectedIndustries,
          roles,
          notes:
            introNotes.trim() ||
            `Role: ${roles.join(", ")} in ${selectedIndustries.join(", ")}. Analyze attached files & links.`,
          links: portfolioLinks.map((l) => l.url),
          fileNames: uploadedFiles.map((f) => f.name),
          files: uploadedFiles,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.result) {
        const s = json.result as PersonalOnboardingSynthesis;
        setAiGeneratedFields(true);
        if (s.profession) setProfession(clampWords(String(s.profession), 120));
        if (s.bio) setBio(clampWords(String(s.bio), 1800));
        if (s.workingStyle) setWorkingStyle(clampWords(String(s.workingStyle), 118));
        if (s.availabilityLabel) {
          const av = s.availabilityLabel.toLowerCase();
          if (av.includes("full")) setAvailabilityLabel("Full-time");
          else if (av.includes("part")) setAvailabilityLabel("Part-time");
          else if (av.includes("weekend") || av.includes("call")) {
            setAvailabilityLabel("Weekend / On-Call");
          } else {
            setAvailabilityLabel("Project-based (~25 hrs/week)");
          }
        }
        if (s.pricingModel) {
          const pm = s.pricingModel.toLowerCase();
          if (pm.includes("fixed")) setPricingModel("Fixed Fee");
          else if (pm.includes("hour") || pm.includes("retain")) setPricingModel("Hourly");
          else setPricingModel("Per Project");
        }
        if (s.goalsSummary) setGoalsFocus(String(s.goalsSummary).trim().slice(0, 900));
        if (s.skills?.length) {
          const cleanedSkills = s.skills
            .map((sk) => {
              const name = String(sk?.name ?? "").trim().slice(0, 80);
              const rawProf = String(sk?.proficiency ?? "").toLowerCase();
              const proficiency: "expert" | "advanced" | "intermediate" =
                rawProf.includes("expert") || rawProf.includes("senior")
                  ? "expert"
                  : rawProf.includes("inter") || rawProf.includes("begin")
                  ? "intermediate"
                  : "advanced";
              return { name, proficiency };
            })
            .filter((sk) => sk.name.length > 0);
          if (cleanedSkills.length > 0) setSkillsList(cleanedSkills);
        }
        if (s.understandingBullets?.length) {
          setDnaBullets(
            s.understandingBullets
              .map((b) => String(b ?? "").trim().slice(0, 240))
              .filter(Boolean)
          );
        }
        const parts: string[] = [];
        if (json.filesAnalyzed > 0) parts.push(`${json.filesAnalyzed} file(s) read`);
        if (json.linksFetched > 0) parts.push(`${json.linksFetched} link(s) crawled`);
        if (parts.length > 0) {
          setAnalyzedBadge(`Gemini AI analyzed: ${parts.join(" + ")}`);
        }
        setStep(3);
      } else {
        setSynthesisError(json.error || "AI analysis unavailable — moved to manual edit.");
        setStep(3);
      }
    } finally {
      setSynthesizing(false);
    }
  }

  async function toggleCircleStarter(
    targetKey: string,
    targetType: "person" | "community" | "opportunity",
    targetName: string,
    targetSubtitle: string
  ) {
    setConnectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(targetKey)) next.delete(targetKey);
      else next.add(targetKey);
      return next;
    });
    await fetch("/api/v1/circle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_connection",
        targetKey,
        targetType,
        targetName,
        targetSubtitle,
        status: targetType === "community" ? "joined" : "connected",
      }),
    }).catch(() => null);
  }

  async function finishSetup(quickSkip = false) {
    setSaving(true);
    setSubmitError(null);
    try {
      const normalizedSkills = quickSkip
        ? []
        : skillsList
            .map((sk) => {
              const name = String(sk.name || "").trim().slice(0, 80);
              const p = String(sk.proficiency || "").toLowerCase();
              const proficiency: "expert" | "advanced" | "intermediate" =
                p === "expert" || p === "intermediate" ? p : "advanced";
              return { name, proficiency };
            })
            .filter((sk) => sk.name.length > 0);

      const normalizedDna = quickSkip
        ? []
        : [
            ...dnaBullets.map((b) => b.trim().slice(0, 240)).filter(Boolean),
            ...(selectedAgents.length
              ? [`Toolkit: ${selectedAgents.join(", ")}`.slice(0, 240)]
              : []),
          ];

      const res = await fetch("/api/v1/me/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedIndustries: quickSkip ? ["Events & Experiences"] : selectedIndustries,
          professionalRoles: quickSkip ? ["Independent Professional"] : roles,
          whatBringsYouHere: quickSkip
            ? ["get_work_done", "offer_services"]
            : goalsTags.length > 0
            ? goalsTags
            : ["get_work_done"],
          fullName: (fullName.trim() || initialName || "CERA Member").slice(0, 120),
          designation: (profession.trim() || roles[0] || "").slice(0, 120),
          location: location.trim().slice(0, 120),
          bio: bio.trim().slice(0, 1800),
          ambitions: quickSkip ? "" : goalsFocus.trim().slice(0, 900),
          workingStyle: workingStyle.trim().slice(0, 120),
          availabilityLabel: availabilityLabel.trim().slice(0, 120),
          pricingModel: pricingModel.trim().slice(0, 80),
          ecosystemPrefs,
          skills: normalizedSkills,
          portfolioLinks: quickSkip
            ? []
            : portfolioLinks
                .map((l) => ({
                  title: (l.title.trim() || "Portfolio").slice(0, 120),
                  url: l.url.trim().slice(0, 500),
                }))
                .filter((l) => l.url.length > 0),
          dnaHighlights: normalizedDna,
          onboardingStep: 10,
          onboardingCompleted: true,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const firstIssue = Array.isArray(errJson?.issues) && errJson.issues[0]
          ? ` (${errJson.issues[0].path?.join(".") || "field"}: ${errJson.issues[0].message})`
          : "";
        setSubmitError((errJson?.error || `Save failed (${res.status})`) + firstIssue);
        return;
      }
      await onComplete();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to save onboarding setup");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <CeraWordmark compact />
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Step {step} of 5
            </span>
            <OutlineButton
              disabled={saving}
              onClick={() => finishSetup(true)}
              className="px-3 py-1 text-[11px]"
            >
              Quick Skip →
            </OutlineButton>
          </div>
        </div>

        <ProgressBar
          value={step * 20}
          label="Individual Setup Journey (V01–V10)"
        />

        <GlowCard glow className="p-5 sm:p-6 space-y-4">
          {/* STAGE 1 (V02): Industry + Multi-Select Professional Identity */}
          {step === 1 && (
            <>
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cera-orange-text)]">
                  <Sparkles className="w-3.5 h-3.5" /> Your Professional Identity (V02)
                </span>
                <h2 className="text-lg font-bold mt-1">
                  Select Industry &amp; How You Work
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LAUNCH_INDUSTRIES.map((ind) => {
                  const selected = selectedIndustries.includes(ind.id);
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() =>
                        toggleItem(selectedIndustries, ind.id, setSelectedIndustries)
                      }
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? "border-[#FF6B00] bg-[#FF6B00]/12"
                          : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{ind.label}</p>
                        <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                          {ind.subtitle}
                        </p>
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold">
                  Select Your Professional Role(s) (Multi-select)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PROFESSIONAL_ROLES.map((r) => {
                    const selected = roles.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleItem(roles, r, setRoles)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-1.5 cursor-pointer ${
                          selected
                            ? "border-[#FF6B00] bg-[#FF6B00]/14 text-[var(--cera-text)]"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        <span className="truncate">{r}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
                />
                <LocationAutocomplete
                  value={location}
                  onChange={setLocation}
                  placeholder="City / Location (e.g. Mumbai, India)"
                />
              </div>

              <OrangeButton onClick={() => setStep(2)} className="w-full py-2.5 text-xs">
                Meet Your Personal CERA <ArrowRight className="w-4 h-4" />
              </OrangeButton>
            </>
          )}

          {/* STAGE 2 (V03): Introduce Yourself (Voice / Chat / Docs / Links) */}
          {step === 2 && (
            <>
              <div className="flex items-center gap-3">
                <CeraSignatureEmblem size={42} glow />
                <div>
                  <h2 className="text-base font-bold">
                    Hi {fullName.split(" ")[0] || "there"}, Introduce Yourself
                  </h2>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    Speak, type, share CV/PDF/ZIP files, or paste portfolio links — CERA builds your Professional DNA.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 rounded-full bg-[var(--cera-nested-bg)] p-1 border border-[var(--cera-border)] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIntroMode("chat")}
                  className={`rounded-full py-1.5 cursor-pointer ${
                    introMode === "chat" ? "bg-[#FF6B00] text-white" : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  Text &amp; Bio
                </button>
                <button
                  type="button"
                  onClick={() => setIntroMode("voice")}
                  className={`rounded-full py-1.5 inline-flex items-center justify-center gap-1 cursor-pointer ${
                    introMode === "voice" ? "bg-[#FF6B00] text-white" : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  <Mic className="w-3 h-3" /> Voice Orb
                </button>
                <button
                  type="button"
                  onClick={() => setIntroMode("files")}
                  className={`rounded-full py-1.5 cursor-pointer ${
                    introMode === "files" ? "bg-[#FF6B00] text-white" : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  CV &amp; Links
                </button>
              </div>

              {introMode === "voice" && (
                <VoiceRecorderWidget
                  title="Speak with CERA"
                  subtitle="Introduce your background, experience, tools, and collaboration goals."
                  onTranscriptChange={(txt) => setIntroNotes(txt)}
                />
              )}

              <textarea
                rows={4}
                value={introNotes}
                onChange={(e) => setIntroNotes(e.target.value)}
                placeholder="e.g. I'm an Event & 3D Designer with 7+ years creating stage concepts, exhibitions & live brand activations. Looking for freelance & agency collaborations..."
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              />

              {introMode === "files" && (
                <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
                  <FileUploadButton
                    label="Upload CV, Portfolio Images or Sample ZIP"
                    accept="image/*,.pdf,.doc,.docx,.txt,.csv,.zip"
                    bucketType="private"
                    category="onboarding-cv"
                    contextType="personal"
                    onUploaded={(up) =>
                      setUploadedFiles((p) => [
                        ...p,
                        {
                          name: up.fileName,
                          storageKey: up.storageKey,
                          mimeType: up.mimeType,
                          bucketType: "private",
                        },
                      ])
                    }
                  />
                  <div className="flex gap-2">
                    <input
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="Label"
                      className="w-32 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <input
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://behance.net/yourprofile"
                      className="flex-1 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-xs outline-none"
                    />
                    <OutlineButton
                      onClick={() => {
                        if (!linkUrl.trim()) return;
                        setPortfolioLinks((p) => [...p, { title: linkTitle.trim() || "Portfolio", url: linkUrl.trim() }]);
                        setLinkUrl("");
                      }}
                      className="px-3 py-1 text-xs"
                    >
                      <Link2 className="w-3 h-3" /> Add
                    </OutlineButton>
                  </div>
                </div>
              )}

              {(uploadedFiles.length > 0 || portfolioLinks.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {uploadedFiles.map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      title="Click to remove file"
                      className="inline-flex items-center gap-1 rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/14 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cera-orange-text)] cursor-pointer"
                    >
                      {f.name} ×
                    </button>
                  ))}
                  {portfolioLinks.map((l, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setPortfolioLinks((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      title="Click to remove link"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-500/14 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                    >
                      {l.title} ×
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <OutlineButton onClick={() => setStep(1)} className="px-4 py-2 text-xs">
                  Back
                </OutlineButton>
                <OrangeButton
                  loading={synthesizing}
                  onClick={runPersonalSynthesis}
                  className="flex-1 py-2.5 text-xs"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Build My Professional DNA →
                </OrangeButton>
              </div>
            </>
          )}

          {/* STAGE 3 (V04-V05): Clarifications, Professional DNA & Skills Map */}
          {step === 3 && (
            <>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label="Your Professional DNA • Editable" tone="green" />
                  {aiGeneratedFields && (
                    <CeraAiGeneratedBadge label="Generated by CERA AI • Editable" />
                  )}
                  {analyzedBadge && <StatusBadge label={analyzedBadge} tone="amber" />}
                </div>
                {synthesisError && (
                  <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
                    {synthesisError}
                  </p>
                )}
                <h2 className="text-base font-bold mt-1.5">
                  Skills Map &amp; Essential Clarifications
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--cera-text-muted)] flex items-center justify-between gap-1.5">
                    <span>Profession / Headline</span>
                    {aiGeneratedFields && <CeraAiGeneratedBadge label="CERA AI" />}
                  </span>
                  <input
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="e.g. Event & Experiential Designer"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--cera-text-muted)]">
                    Pricing Preference
                  </span>
                  <select
                    value={pricingModel}
                    onChange={(e) => setPricingModel(e.target.value)}
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 outline-none"
                  >
                    <option value="Fixed Fee">Fixed Fee</option>
                    <option value="Per Project">Per Project</option>
                    <option value="Hourly">Hourly / Retainer</option>
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold">Availability</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Full-time",
                    "Part-time",
                    "Project-based (~25 hrs/week)",
                    "Weekend / On-Call",
                  ].map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvailabilityLabel(av)}
                      className={`rounded-full px-3 py-1 text-[11px] border cursor-pointer ${
                        availabilityLabel === av
                          ? "bg-[#FF6B00] border-[#FF8C24] text-white font-semibold"
                          : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)]"
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                    Your Goals &amp; Focus (V04)
                  </p>
                  {aiGeneratedFields && <CeraAiGeneratedBadge label="Prefilled by CERA AI" />}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ONBOARDING_GOALS.map((g) => {
                    const active = goalsTags.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleItem(goalsTags, g.id, setGoalsTags)}
                        className={`rounded-full px-3 py-1 text-[11px] border cursor-pointer inline-flex items-center gap-1 ${
                          active
                            ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[var(--cera-text)] font-semibold"
                            : "border-[var(--cera-border)] bg-[var(--cera-input-bg)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-[#FF6B00]" />}
                        {g.label}
                      </button>
                    );
                  })}
                </div>
                <input
                  value={goalsFocus}
                  onChange={(e) => setGoalsFocus(e.target.value)}
                  placeholder="Your Focus (e.g. Grow portfolio, win quality projects, collaborate with teams)"
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none focus:border-[#FF6B00]"
                />
              </div>

              {dnaBullets.length > 0 && (
                <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                      Current Understanding So Far
                    </p>
                    {aiGeneratedFields && <CeraAiGeneratedBadge label="Generated by CERA AI" />}
                  </div>
                  {dnaBullets.slice(0, 3).map((b, i) => (
                    <p key={i} className="text-[11px] text-[var(--cera-text-muted)] leading-relaxed">
                      • {b}
                    </p>
                  ))}
                </div>
              )}

              <div className="space-y-1">
                {aiGeneratedFields && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">Profile Bio</span>
                    <CeraAiGeneratedBadge label="Drafted by CERA AI • Editable" />
                  </div>
                )}
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Polished profile bio..."
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold">Skills &amp; Smart Additions</p>
                  {aiGeneratedFields && <CeraAiGeneratedBadge label="Extracted by CERA AI" />}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {skillsList.map((sk) => (
                    <span
                      key={sk.name}
                      onClick={() =>
                        setSkillsList((p) => p.filter((x) => x.name !== sk.name))
                      }
                      className="rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cera-orange-text)] cursor-pointer"
                    >
                      {sk.name} ×
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <SkillAutocomplete
                    value={newSkillText}
                    onChange={setNewSkillText}
                    existingSkills={skillsList.map((s) => s.name)}
                    industries={selectedIndustries}
                    onSelectSkill={(skillName) => {
                      const clean = skillName.trim();
                      if (!clean) return;
                      setSkillsList((p) =>
                        p.some((x) => x.name.toLowerCase() === clean.toLowerCase())
                          ? p
                          : [...p, { name: clean, proficiency: "advanced" }]
                      );
                      setNewSkillText("");
                    }}
                    placeholder="+ Add skill or tool (e.g. AutoCAD, Blender, Figma)"
                  />
                  <OutlineButton
                    onClick={() => {
                      const clean = newSkillText.trim();
                      if (!clean) return;
                      setSkillsList((p) =>
                        p.some((x) => x.name.toLowerCase() === clean.toLowerCase())
                          ? p
                          : [...p, { name: clean, proficiency: "advanced" }]
                      );
                      setNewSkillText("");
                    }}
                    className="px-3 py-1.5 text-xs shrink-0"
                  >
                    + Add
                  </OutlineButton>
                </div>
              </div>

              <div className="flex gap-2">
                <OutlineButton onClick={() => setStep(2)} className="px-4 py-2 text-xs">
                  Back
                </OutlineButton>
                <OrangeButton
                  onClick={() => {
                    const recAgents = getRecommendedToolkitAgents({
                      industries: selectedIndustries,
                      roleOrHeadline: profession || roles.join(" "),
                      skills: skillsList.map((s) => s.name),
                    });
                    setSelectedAgents(recAgents.slice(0, 2));
                    setStep(4);
                  }}
                  className="flex-1 py-2.5 text-xs"
                >
                  Approve Draft &amp; Build Circle →
                </OrangeButton>
              </div>
            </>
          )}

          {/* STAGE 4 (V06-V08): Working Style, Circle Peers/Communities & AI Toolkit */}
          {step === 4 && (() => {
            const dynamicCircle = matchCircleDiscovery({
              industries: selectedIndustries,
              roleOrHeadline: profession || roles.join(" "),
              skills: skillsList.map((s) => s.name),
            });
            const recommendedAgents = getRecommendedToolkitAgents({
              industries: selectedIndustries,
              roleOrHeadline: profession || roles.join(" "),
              skills: skillsList.map((s) => s.name),
            });
            return (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="text-base font-bold">
                    Working Style, Circle &amp; AI Toolkit (V06–V08)
                  </h2>
                  <StatusBadge label={`Matched: ${dynamicCircle.primaryIndustry}`} tone="orange" />
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Connect with recommended peers, communities, and CERA assistants matched to your profile.
                </p>
              </div>

              <label className="block space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold">Preferred Working Style</span>
                  {aiGeneratedFields && <CeraAiGeneratedBadge label="Generated by CERA AI • Editable" />}
                </div>
                <input
                  value={workingStyle}
                  onChange={(e) => setWorkingStyle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 outline-none"
                />
              </label>

              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  People, Opportunities &amp; Communities for You
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    ...dynamicCircle.people.slice(0, 2),
                    ...dynamicCircle.opportunities.slice(0, 1),
                  ].map((p) => {
                    const active = connectedKeys.has(p.key);
                    return (
                      <div
                        key={p.key}
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{p.name}</p>
                          <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                            {p.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleCircleStarter(p.key, p.type, p.name, p.subtitle)
                          }
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer shrink-0 ${
                            active
                              ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                              : "border-[#FF6B00]/50 text-[var(--cera-orange-text)]"
                          }`}
                        >
                          {active ? "Connected ✓" : "+ Connect"}
                        </button>
                      </div>
                    );
                  })}
                  {dynamicCircle.communities.slice(0, 1).map((c) => {
                    const active = connectedKeys.has(c.key);
                    return (
                      <div
                        key={c.key}
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{c.title}</p>
                          <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                            Community • {c.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleCircleStarter(c.key, "community", c.title, c.subtitle)
                          }
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer shrink-0 ${
                            active
                              ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                              : "border-[#FF6B00]/50 text-[var(--cera-orange-text)]"
                          }`}
                        >
                          {active ? "Joined ✓" : "Join"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Personal AI Toolkit Recommendations
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {recommendedAgents.map((agent) => {
                    const on = selectedAgents.includes(agent);
                    return (
                      <button
                        key={agent}
                        type="button"
                        onClick={() => toggleItem(selectedAgents, agent, setSelectedAgents)}
                        className={`rounded-xl border p-2 text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                          on
                            ? "border-[#FF6B00] bg-[#FF6B00]/14"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                        }`}
                      >
                        <span>{agent}</span>
                        {on && <Check className="w-3.5 h-3.5 text-[#FF6B00]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <OutlineButton onClick={() => setStep(3)} className="px-4 py-2 text-xs">
                  Back
                </OutlineButton>
                <OrangeButton onClick={() => setStep(5)} className="flex-1 py-2.5 text-xs">
                  Review Ecosystem →
                </OrangeButton>
              </div>
            </>
            );
          })()}

          {/* STAGE 5 (V09-V10): Review & Customize Ecosystem Toggles */}
          {step === 5 && (
            <>
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto">
                  <Compass className="w-5 h-5" />
                </div>
                <h2 className="text-base font-bold">Your Setup Is Ready (V09–V10)</h2>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Toggle modules on or off before launching your live CERA Circle workspace.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5">
                {[
                  { key: "skills", title: "Skills & Experience Map", desc: `${skillsList.length} skills extracted` },
                  { key: "communities", title: "Circle Communities & Peers", desc: `${connectedKeys.size} connections selected` },
                  { key: "toolkit", title: "CERA AI Toolkit", desc: selectedAgents.join(", ") || "Task helpers" },
                  { key: "workspace", title: "Planning & Execution Hub", desc: `${workingStyle} • ${pricingModel}` },
                ].map((mod) => (
                  <div key={mod.key} className="flex items-center justify-between gap-3 py-1">
                    <div>
                      <p className="text-xs font-bold">{mod.title}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">{mod.desc}</p>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(ecosystemPrefs[mod.key])}
                      onChange={(val) =>
                        setEcosystemPrefs((prev) => ({ ...prev, [mod.key]: val }))
                      }
                    />
                  </div>
                ))}
              </div>

              {submitError && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-300">
                  {submitError}
                </p>
              )}

              <div className="flex gap-2">
                <OutlineButton onClick={() => setStep(4)} className="px-4 py-2 text-xs">
                  Keep Reviewing
                </OutlineButton>
                <OrangeButton
                  loading={saving}
                  onClick={() => finishSetup(false)}
                  className="flex-1 py-2.5 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve My Setup &amp; Start Working
                </OrangeButton>
              </div>
            </>
          )}
        </GlowCard>
      </div>
    </div>
  );
}
