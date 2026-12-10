"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, BookOpenText, Loader2, Mail, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Aurora } from "@/components/bits/aurora";
import { BlurText } from "@/components/bits/blur-text";
import { ShinyText } from "@/components/bits/shiny-text";

/** Calls the Neon Auth proxy (/api/auth/*); returns an error message or null. */
async function authPost(path: string, body: unknown): Promise<string | null> {
  const res = await fetch(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "include" });
  if (res.ok) return null;
  const j = await res.json().catch(() => ({}));
  return j.message ?? j.error ?? `Request failed (${res.status})`;
}

function LoginForm() {
  const router = useRouter();
  const denied = useSearchParams().get("denied");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(denied ? "This account doesn't have dashboard access. Ask an admin to add you." : null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const err = await authPost("email-otp/send-verification-otp", { email: email.trim().toLowerCase(), type: "sign-in" });
    setBusy(false);
    if (err) setError(err); else setStep("code");
  }

  async function verify(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setError(null);
    const err = await authPost("sign-in/email-otp", { email: email.trim().toLowerCase(), otp });
    setBusy(false);
    if (err) setError(err); else router.replace("/admin");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-6">
      <Aurora />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-sm rounded-2xl border bg-card/80 p-8 shadow-xl backdrop-blur-xl"
      >
        <div className="mb-7 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 text-white shadow-md">
            <BookOpenText className="size-6" />
          </div>
          <div>
            <div className="font-semibold"><ShinyText text="My English Buddy" /></div>
            <div className="text-xs text-muted-foreground">Admin dashboard</div>
          </div>
        </div>

        <h1 className="mb-1 text-xl font-semibold tracking-tight">
          <BlurText text={step === "email" ? "Welcome back" : "Check your email"} key={step} />
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {step === "email" ? "Sign in with a one-time code. No password needed." : <>We sent a 6-digit code to <b className="text-foreground">{email}</b>.</>}
        </p>

        <AnimatePresence mode="wait">
          {step === "email" ? (
            <motion.form key="email" onSubmit={sendCode} className="space-y-4"
              initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.2 }}>
              <div>
                <Label htmlFor="email">Work email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" className="pl-9" />
                </div>
              </div>
              <Button disabled={busy} className="w-full" size="lg">
                {busy && <Loader2 className="animate-spin" />} {busy ? "Sending…" : "Send sign-in code"}
              </Button>
            </motion.form>
          ) : (
            <motion.form key="code" onSubmit={verify} className="space-y-4"
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
              <Input
                inputMode="numeric" autoFocus maxLength={6} required value={otp} aria-label="6-digit code"
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setOtp(v);
                }}
                className="h-14 text-center text-2xl font-semibold tracking-[0.6em]"
              />
              <Button disabled={busy || otp.length !== 6} className="w-full" size="lg">
                {busy && <Loader2 className="animate-spin" />} {busy ? "Checking…" : "Sign in"}
              </Button>
              <Button type="button" variant="ghost" className="w-full text-muted-foreground" onClick={() => { setStep("email"); setOtp(""); setError(null); }}>
                <ArrowLeft /> Use a different email
              </Button>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="mt-4 flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" /> {error}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
