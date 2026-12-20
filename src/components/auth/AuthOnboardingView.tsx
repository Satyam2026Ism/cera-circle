"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { CeraSignatureEmblem, CeraWordmark } from "@/components/brand/CeraIcons";
import {
  GlowCard,
  OrangeButton,
  OutlineButton,
} from "@/components/ui/Primitives";
import { LAUNCH_INDUSTRIES, ONBOARDING_GOALS } from "@/lib/constants";

export function AuthView({
  onSuccessPath = "/me",
  initialError = null,
}: {
  onSuccessPath?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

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
      {/* Ambient top-right & bottom-left orange arcs echoing PDF visual system */}
      <div className="pointer-events-none fixed -top-32 -right-32 w-80 h-80 rounded-full bg-[#FF6B00]/15 blur-[100px]" />
      <div className="pointer-events-none fixed -bottom-32 -left-32 w-80 h-80 rounded-full bg-[#FF6B00]/10 blur-[100px]" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="flex flex-col items-center text-center gap-3">
          <CeraSignatureEmblem size={64} glow />
          <CeraWordmark />
          <p className="text-xs text-[var(--cera-text-muted)] max-w-xs">
            User decides WHAT. CERA Circle enables HOW. Unified identity,
            work execution, and ecosystem discovery.
          </p>
        </div>

        <GlowCard glow className="p-6 space-y-5">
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
                  or email
                </span>
                <span className="h-px w-full bg-[var(--cera-border)]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "signup" && (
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
                        placeholder="e.g. Gourav Sharma"
                        className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
                      />
                    </div>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                    Email Address
                  </span>
                  <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 focus-within:border-[#FF6B00]">
                    <Mail className="w-4 h-4 text-[var(--cera-text-muted)]" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
                    />
                  </div>
                </label>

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
                  {mode === "signup" ? "Continue to Onboarding" : "Sign In"}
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

export function OnboardingWizard({
  initialName,
  onComplete,
}: {
  initialName: string;
  onComplete: () => Promise<void> | void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([
    "Events & Experiences",
  ]);
  const [goals, setGoals] = useState<string[]>(["get_work_done"]);
  const [fullName, setFullName] = useState(initialName);
  const [designation, setDesignation] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  function toggleIndustry(id: string) {
    setSelectedIndustries((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleGoal(id: string) {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function finish(skipIndustries = false) {
    setSaving(true);
    try {
      await fetch("/api/v1/me/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedIndustries: skipIndustries ? [] : selectedIndustries,
          whatBringsYouHere: goals,
          fullName: fullName.trim() || initialName || "CERA Member",
          designation: designation.trim(),
          location: location.trim(),
          onboardingStep: 4,
          onboardingCompleted: true,
        }),
      });
      await onComplete();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between">
          <CeraWordmark compact />
          <span className="text-xs font-medium text-[var(--cera-text-muted)]">
            Step {step} of 3
          </span>
        </div>

        <GlowCard glow className="p-5 sm:p-6 space-y-5">
          {step === 1 && (
            <>
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cera-orange-text)]">
                  <Sparkles className="w-3.5 h-3.5" /> Personalise Your Workspace
                </span>
                <h2 className="text-xl font-bold mt-1">Choose your industries</h2>
                <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                  Industry selection personalises templates and suggestions without
                  restricting any feature. You can switch anytime.
                </p>
              </div>

              <div className="space-y-2.5">
                {LAUNCH_INDUSTRIES.map((ind) => {
                  const selected = selectedIndustries.includes(ind.id);
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => toggleIndustry(ind.id)}
                      className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? "border-[#FF6B00] bg-[#FF6B00]/10 shadow-[0_0_16px_-6px_rgba(255,107,0,0.45)]"
                          : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/50"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--cera-text)]">
                          {ind.label}
                        </p>
                        <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                          {ind.subtitle}
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          selected
                            ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                            : "border-[var(--cera-border)]"
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <OutlineButton onClick={() => setStep(2)}>
                  Choose later
                </OutlineButton>
                <OrangeButton onClick={() => setStep(2)}>
                  Continue <ArrowRight className="w-4 h-4" />
                </OrangeButton>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 className="text-xl font-bold">What brings you here?</h2>
                <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                  Select one or more goals. This tailors your Home and Explore
                  recommendations — never a permission lock.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ONBOARDING_GOALS.map((g) => {
                  const selected = goals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGoal(g.id)}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer flex items-center justify-between ${
                        selected
                          ? "border-[#FF6B00] bg-[#FF6B00]/12"
                          : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                      }`}
                    >
                      <span className="text-sm font-semibold text-[var(--cera-text)]">
                        {g.label}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[var(--cera-orange-text)]" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <OutlineButton onClick={() => setStep(1)}>Back</OutlineButton>
                <OrangeButton onClick={() => setStep(3)}>
                  Continue <ArrowRight className="w-4 h-4" />
                </OrangeButton>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2 className="text-xl font-bold">Quick Basic Identity</h2>
                <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                  Start immediately — detailed business setup, verification, and
                  team invites are ready anytime in Me.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs text-[var(--cera-text-muted)]">
                    Full Name *
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Gourav Sharma"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-[var(--cera-text-muted)]">
                    Profession / Designation (Optional)
                  </span>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Product Manager, Event Producer, Architect"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-[var(--cera-text-muted)]">
                    City / Location (Optional)
                  </span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, India"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <OutlineButton onClick={() => setStep(2)}>Back</OutlineButton>
                <OrangeButton
                  loading={saving}
                  onClick={() => finish(false)}
                >
                  Enter CERA Circle <ArrowRight className="w-4 h-4" />
                </OrangeButton>
              </div>
            </>
          )}
        </GlowCard>
      </div>
    </div>
  );
}
