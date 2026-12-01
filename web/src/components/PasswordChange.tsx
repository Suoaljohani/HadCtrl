"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import * as api from "@/lib/api";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { softSpring } from "@/components/ui";

/** First sign-in with a temporary password: a new one is required (same as the app). */
export default function PasswordChange() {
  const { t } = usePrefs();
  const { refreshUser } = useSession();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const weak = a.length > 0 && a.length < 10;
  const mismatch = b.length > 0 && a !== b;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (a.length < 10 || a !== b) return;
    setBusy(true); setError(null);
    try { await api.changePassword(a); await refreshUser(); }
    catch { setError(t("تعذر تغيير كلمة المرور — جرّب كلمة أقوى", "Couldn't change the password — try a stronger one")); setBusy(false); }
  }

  return (
    <div className="grid min-h-svh place-items-center px-5">
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={softSpring} className="card w-full max-w-md space-y-4 p-8">
        <KeyRound className="size-10 text-primary" />
        <h1 className="text-2xl font-bold">{t("عيّن كلمة مرور جديدة", "Set a new password")}</h1>
        <p className="text-muted">{t("دخلت بكلمة مرور مؤقتة. اختر كلمة مرور خاصة بك لا تقل عن ١٠ أحرف.", "You signed in with a temporary password. Choose your own, at least 10 characters.")}</p>
        <input type="password" autoComplete="new-password" dir="ltr" value={a} onChange={(e) => setA(e.target.value)} placeholder={t("كلمة المرور الجديدة", "New password")} className="w-full rounded-2xl bg-bg px-4 py-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary" />
        {weak && <p className="text-sm text-warn">{t("١٠ أحرف على الأقل", "At least 10 characters")}</p>}
        <input type="password" autoComplete="new-password" dir="ltr" value={b} onChange={(e) => setB(e.target.value)} placeholder={t("تأكيد كلمة المرور", "Confirm password")} className="w-full rounded-2xl bg-bg px-4 py-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary" />
        {mismatch && <p className="text-sm text-warn">{t("كلمتا المرور غير متطابقتين", "Passwords don't match")}</p>}
        {error && <p className="text-sm text-crit">{error}</p>}
        <button disabled={busy || a.length < 10 || a !== b} className="flex w-full items-center justify-center rounded-2xl bg-primary py-3.5 font-semibold text-white disabled:opacity-50">
          {busy ? <Loader2 className="size-5 animate-spin" /> : t("حفظ والمتابعة", "Save and continue")}
        </button>
      </motion.form>
    </div>
  );
}
