"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Bell, Building2, CalendarRange, ChevronDown, FileText, Home, ListChecks, Loader2, LogOut, Search, Settings, Target, WifiOff,
} from "lucide-react";
import * as api from "@/lib/api";
import { roleTitle, seesAll } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { periodTitle } from "@/lib/format";
import { SessionProvider, useSession, useSessionLoader } from "@/lib/session";
import { Avatar, Button, cx, spring } from "@/components/ui";
import SearchPalette from "@/components/SearchPalette";
import PasswordChange from "@/components/PasswordChange";

const TABS = [
  { href: "/app", icon: Home, ar: "الرئيسية", en: "Home" },
  { href: "/app/departments", icon: Building2, ar: "الأقسام", en: "Departments" },
  { href: "/app/performance", icon: Target, ar: "الأداء", en: "Performance" },
  { href: "/app/execution", icon: ListChecks, ar: "التنفيذ", en: "Execution" },
  { href: "/app/reports", icon: FileText, ar: "التقارير", en: "Reports" },
] as const;

const isActive = (path: string, href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

export default function AppShell({ children }: { children: ReactNode }) {
  const load = useSessionLoader();
  const { t } = usePrefs();
  const router = useRouter();

  if (load.status === "loading") {
    return (
      <div className="grid min-h-svh place-items-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo.svg" alt="" className="h-20 w-auto animate-pulse dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-white.svg" alt="" className="hidden h-20 w-auto animate-pulse dark:block" />
          <Loader2 className="size-5 animate-spin text-primary" />
        </motion.div>
      </div>
    );
  }
  if (load.status === "error" || load.status === "no-org") {
    const err = load.status === "error" && load.error instanceof api.ApiError ? load.error : null;
    return (
      <div className="grid min-h-svh place-items-center px-6">
        <div className="card max-w-md p-8 text-center">
          <WifiOff className="mx-auto size-10 text-warn" />
          <h1 className="mt-4 text-xl font-bold">
            {load.status === "no-org" ? t("حسابك غير مرتبط بمستشفى بعد", "Your account isn't linked to a hospital yet") : err ? t(...err.title) : t("تعذر تحميل حسابك", "Couldn't load your account")}
          </h1>
          <p className="mt-2 text-muted">{t("تواصل مع مسؤول النظام إن استمرت المشكلة.", "Contact the system admin if this continues.")}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button onClick={() => location.reload()}>{t("إعادة المحاولة", "Try again")}</Button>
            <Button variant="secondary" onClick={async () => { await api.signOut(); router.replace("/login"); router.refresh(); }}>{t("تسجيل الخروج", "Sign out")}</Button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <SessionProvider value={load.session}>
      {load.session.user.mustChangePassword ? <PasswordChange /> : <Shell>{children}</Shell>}
    </SessionProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const { t } = usePrefs();
  const path = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    try { setUnread((await api.notifications()).filter((n) => !n.read_at).length); } catch { /* badge is best-effort */ }
  }, []);
  useEffect(() => {
    void refreshUnread();
    const id = setInterval(refreshUnread, 60_000);
    const onFocus = () => void refreshUnread();
    window.addEventListener("focus", onFocus);
    window.addEventListener("hc:notifications", onFocus);
    return () => { clearInterval(id); window.removeEventListener("focus", onFocus); window.removeEventListener("hc:notifications", onFocus); };
  }, [refreshUnread]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[264px_1fr]">
      <Sidebar unread={unread} onSearch={() => setSearchOpen(true)} />
      <div className="min-w-0">
        <TopBar unread={unread} onSearch={() => setSearchOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 pb-32 pt-4 sm:px-6 lg:px-10 lg:pb-16 lg:pt-8">{children}</main>
      </div>
      <BottomBar path={path} />
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <span className="sr-only" aria-live="polite">{unread ? t(`${unread} تنبيهات غير مقروءة`, `${unread} unread notifications`) : ""}</span>
    </div>
  );
}

function Sidebar({ unread, onSearch }: { unread: number; onSearch: () => void }) {
  const { t } = usePrefs();
  const path = usePathname();
  const { user } = useSession();
  return (
    <aside className="sticky top-0 hidden h-svh flex-col border-e border-line bg-surface/70 px-4 py-6 backdrop-blur lg:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.svg" alt="" className="h-11 w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo-white.svg" alt="" className="hidden h-11 w-auto dark:block" />
        <div className="leading-tight"><div className="text-lg font-bold">HadCtrl</div><div className="text-xs text-muted">{user.organizationName}</div></div>
      </Link>
      <button onClick={onSearch} className="mb-6 flex items-center gap-2 rounded-xl bg-bg px-3 py-2.5 text-sm text-muted ring-1 ring-line hover:text-ink">
        <Search className="size-4" />{t("بحث…", "Search…")}<kbd className="ms-auto rounded-md bg-surface px-1.5 text-[11px] ring-1 ring-line" dir="ltr">⌘K</kbd>
      </button>
      <nav className="space-y-1">
        {TABS.map((tab) => <NavItem key={tab.href} href={tab.href} icon={tab.icon} label={t(tab.ar, tab.en)} active={isActive(path, tab.href)} />)}
      </nav>
      <div className="my-5 h-px bg-line" />
      <nav className="space-y-1">
        <NavItem href="/app/inbox" icon={Bell} label={t("التنبيهات", "Notifications")} active={path.startsWith("/app/inbox")} badge={unread} />
        <NavItem href="/app/settings" icon={Settings} label={t("الإعدادات", "Settings")} active={path.startsWith("/app/settings")} />
      </nav>
      <Link href="/app/settings" className="mt-auto flex items-center gap-3 rounded-2xl p-2 hover:bg-bg">
        <Avatar name={user.displayName} size={38} />
        <div className="min-w-0 leading-tight"><div className="truncate font-semibold">{user.displayName}</div><div className="truncate text-xs text-muted">{t(...roleTitle(user))}</div></div>
      </Link>
    </aside>
  );
}

function NavItem({ href, icon: Icon, label, active, badge }: { href: string; icon: typeof Home; label: string; active: boolean; badge?: number }) {
  return (
    <Link href={href} className={cx("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors", active ? "text-primary" : "text-muted hover:text-ink")}>
      {active && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-xl bg-primary/10" transition={spring} />}
      <Icon className="relative size-5" />
      <span className="relative">{label}</span>
      {!!badge && (
        <motion.span key={badge} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring}
          className="num relative ms-auto grid min-w-5 place-items-center rounded-full bg-crit px-1.5 text-[11px] font-bold text-white">{badge > 99 ? "99+" : badge}</motion.span>
      )}
    </Link>
  );
}

function TopBar({ unread, onSearch }: { unread: number; onSearch: () => void }) {
  const { t, lang } = usePrefs();
  const { periods, period, setPeriodId, user } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <header className="glass sticky top-0 z-30 border-b border-line">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2.5 sm:px-6 lg:px-10">
        <Link href="/app" className="flex items-center gap-2 lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo.svg" alt="HadCtrl" className="h-9 w-auto dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-white.svg" alt="HadCtrl" className="hidden h-9 w-auto dark:block" />
        </Link>
        <div className="relative">
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
            className="flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-semibold ring-1 ring-line hover:ring-primary/40">
            <CalendarRange className="size-4 text-primary" />
            {period ? periodTitle(period, lang) : t("لا فترة", "No period")}
            {period && period.state !== "open" && <span className="rounded-full bg-warn/15 px-1.5 text-[10px] text-warn">{period.state === "frozen" ? t("مقفلة", "Closed") : period.state === "review" ? t("مراجعة", "Review") : t("مخططة", "Planned")}</span>}
            <ChevronDown className={cx("size-4 text-muted transition-transform", open && "rotate-180")} />
          </button>
          <AnimatePresence>
            {open && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                <motion.ul initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={spring}
                  className="card absolute start-0 z-50 mt-2 max-h-80 w-64 overflow-auto p-1.5">
                  {periods.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => { setPeriodId(p.id); setOpen(false); }}
                        className={cx("flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm hover:bg-bg", p.id === period?.id && "bg-primary/10 font-semibold text-primary")}>
                        {periodTitle(p, lang)}
                        {p.state === "open" && <span className="size-2 rounded-full bg-good" />}
                      </button>
                    </li>
                  ))}
                  {!periods.length && <li className="px-3 py-2 text-sm text-muted">{t("لا توجد فترات بعد", "No periods yet")}</li>}
                </motion.ul>
              </>
            )}
          </AnimatePresence>
        </div>
        <div className="ms-auto flex items-center gap-1">
          <button onClick={onSearch} className="grid size-10 place-items-center rounded-full hover:bg-line/60 lg:hidden" aria-label={t("بحث", "Search")}><Search className="size-5" /></button>
          <Link href="/app/inbox" className="relative grid size-10 place-items-center rounded-full hover:bg-line/60" aria-label={t("التنبيهات", "Notifications")}>
            <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 0] } : {}} transition={{ duration: 0.6 }}><Bell className="size-5" /></motion.span>
            {!!unread && <span className="num absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-crit px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
          </Link>
          <Link href="/app/settings" className="lg:hidden" aria-label={t("الإعدادات", "Settings")}><Avatar name={user.displayName} size={34} /></Link>
          <button onClick={async () => { await api.signOut(); router.replace("/login"); router.refresh(); }}
            className="hidden size-10 place-items-center rounded-full text-muted hover:bg-line/60 hover:text-ink lg:grid" aria-label={t("تسجيل الخروج", "Sign out")}>
            <LogOut className="size-5 rtl:-scale-x-100" />
          </button>
        </div>
      </div>
      {seesAll(user) && user.isDemo && <div className="bg-warn/15 py-1 text-center text-xs font-semibold text-warn">{t("بيئة تجريبية — بيانات للعرض", "Demo environment — sample data")}</div>}
    </header>
  );
}

function BottomBar({ path }: { path: string }) {
  const { t } = usePrefs();
  return (
    <nav className="glass-strong fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[26px] p-1.5 shadow-card ring-1 ring-line lg:hidden" style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}>
      {TABS.map((tab) => {
        const on = isActive(path, tab.href);
        const Icon = tab.icon;
        return (
          <Link key={tab.href} href={tab.href} className={cx("relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-2 text-[11px] font-semibold", on ? "text-primary" : "text-muted")}>
            {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[20px] bg-primary/12" transition={spring} />}
            <motion.span animate={{ y: on ? -1 : 0, scale: on ? 1.08 : 1 }} transition={spring} className="relative"><Icon className="size-[22px]" /></motion.span>
            <span className="relative">{t(tab.ar, tab.en)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
