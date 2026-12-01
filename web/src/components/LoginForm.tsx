"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { ApiError, signIn } from "@/lib/api";
import { usePrefs } from "@/lib/i18n";
import { softSpring } from "@/components/ui";

/** Same accounts as the iPhone app (Supabase Auth, email + password). */
export default function LoginForm() {
  const { t, lang, setLang } = usePrefs();
  const router = useRouter();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  const next = (() => {
    const n = params.get("next");
    return n && n.startsWith("/app") && !n.startsWith("//") ? n : "/app";
  })();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      router.replace(next);
      router.refresh();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "unknown";
      setError(code === "auth_invalid" ? t("البريد أو كلمة المرور غير صحيحة", "Incorrect email or password") : t("تعذر الاتصال بالخادم، حاول مجددًا", "Couldn't reach the server, try again"));
      setShake((s) => s + 1);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#0b1d22] lg:block">
        <motion.img src="/img/corridor.jpg" alt="" initial={{ scale: 1.2 }} animate={{ scale: 1.05 }} transition={{ duration: reduce ? 0 : 2.4, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1d22] via-[#0b1d22]/40 to-[#0b1d22]/20" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.3 }} className="max-w-md text-4xl font-bold leading-tight">
            {t("حساب واحد، على iPhone وعلى الويب.", "One account, on iPhone and on the web.")}
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-3 max-w-md text-white/75">
            {t("ادخل ببيانات حسابك في تطبيق HadCtrl نفسها.", "Use the same credentials as the HadCtrl app.")}
          </motion.p>
        </div>
      </div>

      <div className="relative flex flex-col px-6 py-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
            <ArrowRight className="size-4 ltr:rotate-180" />{t("الرئيسية", "Home")}
          </Link>
          <button onClick={() => setLang(lang === "ar" ? "en" : "ar")} className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted ring-1 ring-line hover:text-ink">
            {lang === "ar" ? "English" : "العربية"}
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <motion.div initial={{ opacity: 0, scale: 0.8, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={softSpring} className="mb-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo.svg" alt={t("شعار مستشفى الحديثة العام", "Alhadithah General Hospital logo")} className="h-24 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo-white.svg" alt={t("شعار مستشفى الحديثة العام", "Alhadithah General Hospital logo")} className="hidden h-24 w-auto dark:block" />
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.05 }} className="text-3xl font-bold">{t("تسجيل الدخول", "Sign in")}</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="mt-1 text-muted">{t("مرحبًا بعودتك إلى HadCtrl", "Welcome back to HadCtrl")}</motion.p>

          <motion.form key={shake} onSubmit={submit} className="mt-8 space-y-4"
            animate={shake && !reduce ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
            <Field icon={<Mail className="size-4" />} label={t("البريد الإلكتروني", "Email")}>
              <input type="email" required autoComplete="username" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent py-3 text-start outline-none placeholder:text-muted/60" placeholder="name@hospital.sa" />
            </Field>
            <Field icon={<Lock className="size-4" />} label={t("كلمة المرور", "Password")}
              trailing={<button type="button" onClick={() => setShow((s) => !s)} className="text-muted hover:text-ink" aria-label={show ? t("إخفاء", "Hide") : t("إظهار", "Show")}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>}>
              <input type={show ? "text" : "password"} required autoComplete="current-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent py-3 text-start outline-none" />
            </Field>
            <AnimatePresence>
              {error && (
                <motion.div role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 overflow-hidden rounded-2xl bg-crit/10 px-4 py-3 text-sm font-medium text-crit">
                  <AlertCircle className="size-4 shrink-0" />{error}
                </motion.div>
              )}
            </AnimatePresence>
            <motion.button type="submit" disabled={busy} whileTap={{ scale: 0.97 }}
              className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary py-3.5 font-semibold text-white shadow-[0_10px_30px_-10px_var(--primary)] disabled:opacity-80">
              {busy ? <Loader2 className="size-5 animate-spin" /> : t("دخول", "Sign in")}
            </motion.button>
          </motion.form>
          <p className="mt-6 text-center text-sm text-muted">{t("نسيت كلمة المرور؟ تواصل مع مسؤول النظام في المستشفى.", "Forgot your password? Contact the hospital's system admin.")}</p>
        </div>
      </div>
    </div>
  );
}

function Field({ icon, label, trailing, children }: { icon: React.ReactNode; label: string; trailing?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <span className="flex items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-line transition-shadow focus-within:ring-2 focus-within:ring-primary">
        <span className="text-muted">{icon}</span>
        {children}
        {trailing}
      </span>
    </label>
  );
}
