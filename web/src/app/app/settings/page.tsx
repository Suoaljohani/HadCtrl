"use client";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Globe, LogOut, Monitor, Moon, ShieldCheck, Smartphone, Sun } from "lucide-react";
import * as api from "@/lib/api";
import { roleTitle } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import type { Theme } from "@/lib/prefs";
import { useSession } from "@/lib/session";
import { Avatar, Button, Card, PageHeader, Reveal, Segmented } from "@/components/ui";

export default function SettingsPage() {
  const { t, lang, setLang, theme, setTheme } = usePrefs();
  const { user } = useSession();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={t("الإعدادات", "Settings")} />
      <Reveal>
        <Card className="relative overflow-hidden p-6">
          <div className="chevron-bg absolute inset-0 opacity-40" />
          <div className="relative flex items-center gap-4">
            <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}><Avatar name={user.displayName} size={64} /></motion.div>
            <div><div className="text-xl font-bold">{user.displayName}</div><div className="text-muted">{t(...roleTitle(user))}{user.jobTitle ? ` · ${user.jobTitle}` : ""}</div><div className="text-sm text-muted">{user.organizationName}</div></div>
          </div>
          {!!user.departments.length && (
            <div className="relative mt-4 flex flex-wrap gap-2">
              {user.departments.map((d) => <span key={d.id} className="rounded-full bg-bg px-3 py-1 text-sm ring-1 ring-line">{d.nameAr}</span>)}
            </div>
          )}
        </Card>
      </Reveal>
      <Reveal delay={0.05}>
        <Card className="space-y-5 p-6">
          <h2 className="font-bold">{t("المظهر", "Appearance")}</h2>
          <Segmented<Theme> id="theme" value={theme} onChange={setTheme} options={[
            { value: "system", label: t("تلقائي", "System") }, { value: "light", label: t("نهاري", "Light") }, { value: "dark", label: t("ليلي", "Dark") },
          ]} />
          <div className="flex gap-3 text-muted">{theme === "system" ? <Monitor className="size-5" /> : theme === "light" ? <Sun className="size-5" /> : <Moon className="size-5" />}<span className="text-sm">{t("يُحفظ على هذا المتصفح.", "Saved in this browser.")}</span></div>
          <div className="h-px bg-line" />
          <h2 className="flex items-center gap-2 font-bold"><Globe className="size-5 text-primary" />{t("اللغة", "Language")}</h2>
          <Segmented id="lang" value={lang} onChange={setLang} options={[{ value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />
        </Card>
      </Reveal>
      <Reveal delay={0.1}>
        <Card className="divide-y divide-line">
          <div className="flex items-start gap-3 p-5"><ShieldCheck className="mt-0.5 size-5 text-good" /><div><div className="font-semibold">{t("الأمان", "Security")}</div><p className="text-sm text-muted">{t("جلستك محفوظة بملفات تعريف آمنة. الصلاحيات تُفرض على الخادم بنفس قواعد التطبيق.", "Your session uses secure cookies. Permissions are enforced on the server with the same rules as the app.")}</p></div></div>
          <div className="flex items-start gap-3 p-5"><Smartphone className="mt-0.5 size-5 text-primary" /><div><div className="font-semibold">{t("تطبيق iPhone", "iPhone app")}</div><p className="text-sm text-muted">{t("Face ID والتنبيهات الفورية متاحة في التطبيق بالحساب نفسه.", "Face ID and push notifications are available in the app with the same account.")}</p></div></div>
        </Card>
      </Reveal>
      <Button variant="danger" className="w-full" onClick={async () => { await api.signOut(); router.replace("/login"); router.refresh(); }}><LogOut className="size-4 rtl:-scale-x-100" />{t("تسجيل الخروج", "Sign out")}</Button>
    </div>
  );
}
