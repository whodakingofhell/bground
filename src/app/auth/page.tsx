"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ShieldCheck, UserPlus, LogIn, KeyRound, CheckCircle2, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ScrollReveal } from "@/components/ScrollReveal";

function AuthFormContent() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const router = useRouter();

  // Shared state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Legit-user check & 2FA state
  const [legitSlider, setLegitSlider] = useState(0);
  const isLegitVerified = legitSlider >= 95;
  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [twoFactorPreviewCode, setTwoFactorPreviewCode] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");

  // Signup state
  const [name, setName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");
  const [planInterest, setPlanInterest] = useState<"free" | "pro_waitlist">("free");

  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "signin" && !isLegitVerified) {
      setError("Slide the Studio Gate bar all the way to the right to confirm you are a real user.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? {
              name,
              email,
              contactNumber,
              billingAddress: { street, city, postalCode, country },
              planInterest,
              password,
            }
          : { email, password, legitUserToken: `human_${Date.now()}_${legitSlider}` };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }

      if (data.requiresTwoFactor) {
        setChallengeToken(data.challengeToken);
        setTwoFactorPreviewCode(data.twoFactorPreviewCode || "");
        setTwoFactorStep(true);
        setLoading(false);
        return;
      }

      if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/studio");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleVerify2FA(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken, code: twoFactorCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid 2FA code.");
        setLoading(false);
        return;
      }
      if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/studio");
      }
      router.refresh();
    } catch {
      setError("Network error verifying 2FA.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left editorial panel */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#E3DBD5] bg-[#FAF1EC] p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4A6B5D]/12 px-3 py-1 text-xs font-medium text-[#345044]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Encrypted &amp; CSRF-Protected
            </span>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#1E1815]">
              {mode === "signup" ? "Create your BGround studio account" : "Welcome back to BGround"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#625952]">
              {mode === "signup"
                ? "Sign up once to unlock zero-credit background removal, Marketplace presets, and the 1–30s Reel Editor. Billing details are stored securely to help us plan upcoming Pro features."
                : "Sign in to access your local-first background studio, reel editor, and direct founder support."}
            </p>
          </div>

          <div className="mt-8 space-y-3 rounded-2xl border border-[#E3DBD5] bg-white p-4 text-xs text-[#625952]">
            <div className="flex items-center gap-2 font-semibold text-[#1E1815]">
              <Lock className="h-4 w-4 text-[#84492E]" />
              Security Guarantee
            </div>
            <p>
              Passwords are salted and hashed with <code className="text-[#1E1815]">scrypt</code>.
              Sessions use signed <code className="text-[#1E1815]">HttpOnly</code> cookies, and
              your raw studio images are processed locally in your browser.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <ScrollReveal delayMs={100} className="lg:col-span-7">
        <div className="bground-card rounded-3xl border border-[#E3DBD5] bg-white p-6 shadow-xs sm:p-8">
          {twoFactorStep ? (
            <form onSubmit={handleVerify2FA} className="bground-modal-in space-y-5">
              <button
                type="button"
                onClick={() => {
                  setTwoFactorStep(false);
                  setTwoFactorCode("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#625952] hover:text-[#1E1815]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign in
              </button>

              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A6B5D]/15 text-[#4A6B5D]">
                  <KeyRound className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-[#1E1815]">
                    2-Step Security Check (2FA)
                  </h2>
                  <p className="text-xs text-[#625952]">
                    Enter the 6-digit code to finish unlocking your studio.
                  </p>
                </div>
              </div>

              {twoFactorPreviewCode && (
                <div className="rounded-2xl border border-[#4A6B5D]/30 bg-[#4A6B5D]/10 p-4 text-xs text-[#1E1815]">
                  <p className="font-semibold text-[#345044]">Your Studio Authenticator Code:</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="font-mono text-2xl font-bold tracking-[0.25em] text-[#1E1815]">
                      {twoFactorPreviewCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTwoFactorCode(twoFactorPreviewCode)}
                      className="rounded-xl bg-[#4A6B5D] px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
                    >
                      Auto-fill code
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-[#A95A38]/40 bg-[#A95A38]/10 px-4 py-3 text-sm text-[#84492E]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#625952]">
                  6-Digit 2FA Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="mt-1.5 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-4 py-3 text-center font-mono text-2xl tracking-[0.35em] text-[#1E1815] outline-none transition focus:border-[#A95A38] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading || twoFactorCode.length !== 6}
                className="w-full rounded-xl bg-[#1E1815] py-3 text-sm font-medium text-[#FDF5F0] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#332D28] disabled:opacity-50"
              >
                {loading ? "Verifying 2FA..." : "Verify & Enter Studio"}
              </button>
            </form>
          ) : (
            <>
          <div className="flex rounded-xl border border-[#E3DBD5] bg-[#FDF5F0] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                mode === "signin"
                  ? "bg-white text-[#1E1815] shadow-xs"
                  : "text-[#625952] hover:text-[#1E1815]"
              }`}
            >
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                mode === "signup"
                  ? "bg-white text-[#1E1815] shadow-xs"
                  : "text-[#625952] hover:text-[#1E1815]"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Create account
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#A95A38]/40 bg-[#A95A38]/10 px-4 py-3 text-sm text-[#84492E]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#625952]">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="mt-1.5 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-3.5 py-2.5 text-sm text-[#1E1815] outline-none transition focus:border-[#A95A38] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#625952]">
                      Contact Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+63 917 555 0142"
                      className="mt-1.5 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-3.5 py-2.5 text-sm text-[#1E1815] outline-none transition focus:border-[#A95A38] focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#625952]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="mt-1.5 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-3.5 py-2.5 text-sm text-[#1E1815] outline-none transition focus:border-[#A95A38] focus:bg-white"
              />
            </div>

            {mode === "signup" && (
              <div className="space-y-3 rounded-2xl border border-[#EAE4D9] bg-[#FAF1EC] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#625952]">
                  Billing Information / Address (For Future Subscriptions)
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#625952]">Street Address</label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="124 Studio Lane, Suite 4B"
                    className="mt-1 w-full rounded-xl border border-[#E3DBD5] bg-white px-3.5 py-2 text-sm text-[#1E1815] outline-none focus:border-[#A95A38]"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#625952]">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Makati"
                      className="mt-1 w-full rounded-xl border border-[#E3DBD5] bg-white px-3.5 py-2 text-sm text-[#1E1815] outline-none focus:border-[#A95A38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#625952]">Postal Code</label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="1200"
                      className="mt-1 w-full rounded-xl border border-[#E3DBD5] bg-white px-3.5 py-2 text-sm text-[#1E1815] outline-none focus:border-[#A95A38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#625952]">Country</label>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Philippines"
                      className="mt-1 w-full rounded-xl border border-[#E3DBD5] bg-white px-3.5 py-2 text-sm text-[#1E1815] outline-none focus:border-[#A95A38]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#625952]">
                    Plan Preference
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPlanInterest("free")}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                        planInterest === "free"
                          ? "border-[#4A6B5D] bg-[#4A6B5D]/10 text-[#1E1815]"
                          : "border-[#E3DBD5] bg-white text-[#625952]"
                      }`}
                    >
                      <span className="block font-semibold">Free Starter</span>
                      <span>Core cutouts &amp; 1–30s reels</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanInterest("pro_waitlist")}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                        planInterest === "pro_waitlist"
                          ? "border-[#A95A38] bg-[#A95A38]/10 text-[#1E1815]"
                          : "border-[#E3DBD5] bg-white text-[#625952]"
                      }`}
                    >
                      <span className="block font-semibold">Pro Waitlist</span>
                      <span>Batch export &amp; team presets</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#625952]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-[#E3DBD5] bg-[#FAF1EC] px-3.5 py-2.5 text-sm text-[#1E1815] outline-none transition focus:border-[#A95A38] focus:bg-white"
              />
              {mode === "signup" && (
                <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  {[
                    { ok: passwordChecks.length, label: "8+ chars" },
                    { ok: passwordChecks.upper, label: "Uppercase" },
                    { ok: passwordChecks.lower, label: "Lowercase" },
                    { ok: passwordChecks.digit, label: "Number" },
                  ].map((c) => (
                    <span
                      key={c.label}
                      className={`rounded-full px-2.5 py-0.5 ${
                        c.ok
                          ? "bg-[#4A6B5D]/15 text-[#345044]"
                          : "bg-[#F4ECE7] text-[#625952]"
                      }`}
                    >
                      {c.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {mode === "signin" && (
              <div className="rounded-2xl border border-[#E3DBD5] bg-[#FAF1EC] p-3.5 transition-all duration-300">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1E1815]">
                    Quick Human Check (Slide to unlock)
                  </span>
                  {isLegitVerified ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#4A6B5D]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-[#625952]">{legitSlider}%</span>
                  )}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={legitSlider}
                  onChange={(e) => setLegitSlider(Number(e.target.value))}
                  aria-label="Slide to verify you are a real user"
                  className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E3DBD5] accent-[#A95A38]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (mode === "signin" && !isLegitVerified)}
              className="mt-2 w-full rounded-xl bg-[#1E1815] py-3 text-sm font-medium text-[#FDF5F0] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#332D28] disabled:opacity-50"
            >
              {loading
                ? "Securing session..."
                : mode === "signup"
                  ? "Create account & enter Studio"
                  : "Continue to 2FA Check"}
            </button>
          </form>
            </>
          )}
        </div>
        </ScrollReveal>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-[#FDF5F0]">
      <Navbar user={null} />
      <Suspense fallback={<div className="p-12 text-center text-sm text-[#625952]">Loading...</div>}>
        <AuthFormContent />
      </Suspense>
    </div>
  );
}
