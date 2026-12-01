"use client";
import {
  AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform,
  type MotionValue,
} from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, BadgeCheck, Bell, Building2, ClipboardCheck, FileText, Fingerprint, Gauge,
  Globe, LayoutDashboard, ListChecks, Moon, PenLine, Search, ShieldCheck, Smartphone, Sun, Target, Trophy,
} from "lucide-react";
import { usePrefs } from "@/lib/i18n";
import { Ring, cx, softSpring, spring } from "@/components/ui";

export default function Landing({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="relative overflow-x-clip">
      <ScrollProgress />
      <Nav signedIn={signedIn} />
      <Hero signedIn={signedIn} />
      <Ticker />
      <Story />
      <Principles />
      <Gallery />
      <TwoDoors signedIn={signedIn} />
      <Footer />
    </div>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });
  const { lang } = usePrefs();
  return <motion.div style={{ scaleX, transformOrigin: lang === "ar" ? "right" : "left" }} className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-primary" />;
}

function PrefToggles({ light }: { light?: boolean }) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  const dark = theme === "dark" || (theme === "system" && typeof document !== "undefined" && document.documentElement.dataset.theme === "dark");
  const btn = cx("grid size-9 place-items-center rounded-full transition-colors", light ? "text-white hover:bg-white/15" : "text-ink hover:bg-line/60");
  return (
    <div className="flex items-center gap-1">
      <button className={cx("flex h-9 items-center rounded-full px-2.5 text-sm font-semibold transition-colors sm:px-3", light ? "text-white hover:bg-white/15" : "text-ink hover:bg-line/60")} onClick={() => setLang(lang === "ar" ? "en" : "ar")} aria-label={t("English", "العربية")}>
        <Globe className="me-1 hidden size-4 sm:block" />{lang === "ar" ? "EN" : "ع"}
      </button>
      <button className={btn} onClick={() => setTheme(dark ? "light" : "dark")} aria-label={t("تبديل المظهر", "Toggle appearance")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={dark ? "d" : "l"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

function Nav({ signedIn }: { signedIn: boolean }) {
  const { t, lang } = usePrefs();
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 80));
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...softSpring, delay: 0.1 }}
      className="fixed inset-x-0 top-3 z-50 flex justify-center px-4"
    >
      <motion.nav
        animate={{ maxWidth: solid ? 880 : 1200, paddingBlock: solid ? 6 : 10 }}
        transition={spring}
        className={cx("flex w-full items-center justify-between gap-3 rounded-full px-3 transition-colors duration-300",
          solid ? "glass shadow-card ring-1 ring-line" : "bg-transparent")}
      >
        <Link href="/" className="flex items-center gap-2 ps-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={solid ? "/img/logo.svg" : "/img/logo-white.svg"} alt="" className="size-9 object-contain dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-white.svg" alt="" className="hidden size-9 object-contain dark:block" />
          <span className={cx("hidden text-lg font-bold tracking-tight min-[400px]:inline", solid ? "text-ink" : "text-white")}>HadCtrl</span>
        </Link>
        <div className="hidden items-center gap-6 text-sm font-medium md:flex">
          {[["#story", t("المنصة", "Platform")], ["#principles", t("المبادئ", "Principles")], ["#doors", t("التطبيق والموقع", "App & web")]].map(([h, l]) => (
            <a key={h} href={h} className={cx("transition-opacity hover:opacity-70", solid ? "text-ink" : "text-white/90")}>{l}</a>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <PrefToggles light={!solid} />
          <Link href={signedIn ? "/app" : "/login"}
            className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-2 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_var(--primary)] sm:px-4">
            {signedIn ? t("لوحة التحكم", "Dashboard") : t("تسجيل الدخول", "Sign in")}
            <Arrow className="size-4 transition-transform group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" />
          </Link>
        </div>
      </motion.nav>
    </motion.header>
  );
}

const CHEVRONS = [0, 1, 2, 3, 4];

function Hero({ signedIn }: { signedIn: boolean }) {
  const { t, lang } = usePrefs();
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "28%"]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.08, reduce ? 1.08 : 1.25]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const cardsY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -220]);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  const headline = t("قيادة المستشفى، بوضوح لحظي.", "Run the hospital with real-time clarity.").split(" ");

  return (
    <section ref={ref} className="relative h-[112svh] min-h-[720px] overflow-hidden bg-[#0b1d22]">
      <motion.div style={{ y: imgY, scale: imgScale }} className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/building.jpg" alt={t("مبنى مستشفى الحديثة العام", "Alhadithah General Hospital building")} className="size-full object-cover" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1d22]/70 via-[#0b1d22]/45 to-[var(--bg)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_30%,rgb(11_29_34/0.65))]" />

      {/* Chevron motif (the corridor walls) drawn on load */}
      <svg className="pointer-events-none absolute -bottom-10 end-0 h-[70%] w-[46%] opacity-50 ltr:-scale-x-100" viewBox="0 0 400 600" fill="none" aria-hidden>
        {CHEVRONS.map((i) => (
          <motion.path key={i} d={`M ${-40 + i * 70} 600 L ${120 + i * 70} 300 L ${-40 + i * 70} 0`}
            stroke={i % 2 ? "#3fb5a9" : "#b4eed3"} strokeWidth={i % 2 ? 10 : 4} strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: reduce ? 0 : 1.8, delay: reduce ? 0 : 0.4 + i * 0.15, ease: [0.65, 0, 0.35, 1] }} />
        ))}
      </svg>

      <motion.div style={{ y: textY, opacity: fade }} className="relative z-10 mx-auto flex h-[100svh] max-w-6xl flex-col justify-center px-5 pt-24">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.2 }}
          className="mb-6 inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white ring-1 ring-white/25 backdrop-blur-md">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#b4eed3] opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-[#b4eed3]" /></span>
          {t("مستشفى الحديثة العام · تجمع الجوف الصحي", "Alhadithah General Hospital · AlJouf Health Cluster")}
        </motion.div>
        <h1 className="max-w-4xl text-5xl font-bold leading-[1.1] tracking-tight text-white sm:text-7xl">
          {headline.map((w, i) => (
            <motion.span key={i + w} className="inline-block"
              initial={{ opacity: 0, y: 40, rotateX: -50, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)" }}
              transition={{ ...softSpring, delay: reduce ? 0 : 0.35 + i * 0.08 }}>
              {w}&nbsp;
            </motion.span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.9 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">
          {t("الأقسام والأهداف والمؤشرات والمهام والتقارير الدورية والمنجزات — بحساب واحد على iPhone وعلى الويب، بنفس البيانات ونفس الصلاحيات.",
            "Departments, goals, indicators, tasks, recurring reports and achievements — one account on iPhone and on the web, with the same data and the same permissions.")}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 1.05 }} className="mt-9 flex flex-wrap gap-3">
          <Link href={signedIn ? "/app" : "/login"} className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-[#16343e] shadow-2xl shadow-black/30">
            {signedIn ? t("افتح لوحة التحكم", "Open the dashboard") : t("ادخل بحسابك", "Sign in with your account")}
            <Arrow className="size-4 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
          </Link>
          <a href="#story" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 font-semibold text-white ring-1 ring-white/30 backdrop-blur-md hover:bg-white/15">
            {t("جولة في المنصة", "Take the tour")}
          </a>
        </motion.div>
      </motion.div>

      {/* Floating glass cards */}
      <motion.div style={{ y: cardsY }} className="pointer-events-none absolute bottom-[14%] end-[5%] z-10 hidden lg:block">
        <motion.div initial={{ opacity: 0, x: -40, rotate: -4 }} animate={{ opacity: 1, x: 0, rotate: -3 }} transition={{ ...softSpring, delay: 1.2 }}
          className="w-72 rounded-3xl bg-white/12 p-5 text-white ring-1 ring-white/25 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <Ring value={86} size={84} stroke={9} tone="good"><span className="num text-lg font-bold">{lang === "ar" ? "٨٦٪" : "86%"}</span></Ring>
            <div>
              <div className="text-xs text-white/70">{t("تغطية البيانات", "Data coverage")}</div>
              <div className="text-lg font-bold">{t("حكم مؤقت", "Provisional")}</div>
              <div className="text-xs text-white/60">{t("يُعرض مع كل نتيجة", "Shown with every score")}</div>
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0, rotate: 2 }} transition={{ ...softSpring, delay: 1.4 }}
          className="-mt-3 ms-24 w-64 rounded-3xl bg-white/12 p-4 text-white ring-1 ring-white/25 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-[#b4eed3]/20"><ClipboardCheck className="size-5 text-[#b4eed3]" /></div>
            <div><div className="text-sm font-bold">{t("تقرير بانتظار مراجعتك", "Report awaiting your review")}</div><div className="text-xs text-white/65">{t("المختبر · قبل يومين", "Laboratory · 2 days ago")}</div></div>
          </div>
        </motion.div>
      </motion.div>

      <motion.div style={{ opacity: fade }} className="absolute inset-x-0 bottom-[9%] z-10 flex justify-center">
        <motion.div animate={reduce ? {} : { y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="flex h-10 w-6 justify-center rounded-full ring-2 ring-white/40">
          <motion.span animate={reduce ? {} : { y: [4, 16, 4], opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="mt-1 size-1.5 rounded-full bg-white" />
        </motion.div>
      </motion.div>
    </section>
  );
}

function Ticker() {
  const { t } = usePrefs();
  const reduce = useReducedMotion();
  const items = [
    t("البيانات الناقصة ليست صفرًا", "Missing data is not zero"),
    t("التغطية تُعرض مع كل نتيجة", "Coverage shown with every score"),
    t("الاستلام ≠ المراجعة ≠ الاعتماد", "Received ≠ reviewed ≠ approved"),
    t("سجل تدقيق لكل قرار", "An audit trail for every decision"),
    t("توقيع بخط اليد على الاعتماد", "Handwritten sign-off on approvals"),
    t("صلاحيات تُفرض على الخادم", "Permissions enforced on the server"),
  ];
  return (
    <div className="relative z-10 -mt-14 overflow-hidden border-y border-line bg-surface/80 py-4 backdrop-blur" dir="ltr">
      <motion.div className="flex w-max gap-10 whitespace-nowrap" animate={reduce ? {} : { x: ["0%", "-50%"] }} transition={{ repeat: Infinity, duration: 40, ease: "linear" }}>
        {[...items, ...items].map((s, i) => (
          <span key={i} className="flex items-center gap-3 text-base font-semibold text-ink/80">
            <BadgeCheck className="size-5 text-primary" />{s}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// MARK: Pinned scroll story

type Chapter = { icon: typeof Gauge; ar: [string, string]; en: [string, string]; screen: (lang: "ar" | "en") => React.ReactNode };

function Story() {
  const { t, lang } = usePrefs();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);
  const chapters: Chapter[] = [
    { icon: LayoutDashboard, ar: ["الرئيسية", "لوحة المدير: النتيجة المقاسة مع تغطية البيانات، وما ينتظر قرارك، ونبض الأقسام — قابلة للتخصيص."], en: ["Home", "The director's board: measured score with data coverage, what awaits your decision, and the pulse of every department — customizable."], screen: ScreenHome },
    { icon: Building2, ar: ["الأقسام", "بطاقة لكل قسم: المهام المفتوحة والمتأخرة والتقارير المستحقة، مع رئيس القسم والفريق."], en: ["Departments", "A card per department: open and overdue tasks, reports due, with the head and the team."], screen: ScreenDepts },
    { icon: Target, ar: ["الأداء", "أهداف ومؤشرات بمستهدفات واضحة. لا متوسطات لوحدات غير متوافقة، ولا قراءة تُحسب قبل اعتمادها."], en: ["Performance", "Goals and indicators with clear targets. No averaging incompatible units, and no reading counts before it is approved."], screen: ScreenPerf },
    { icon: ListChecks, ar: ["التنفيذ", "مهام بدورة حياة كاملة من الإسناد إلى الاعتماد، ومنجزات موثقة بالأثر والمستفيد."], en: ["Execution", "Tasks with a full lifecycle from assignment to approval, and achievements documented with impact."], screen: ScreenExec },
    { icon: FileText, ar: ["التقارير", "تقارير دورية تفرّق بين الاستلام والمراجعة والإعادة والاعتماد، وتحفظ أول وقت تسليم."], en: ["Reports", "Recurring reports that separate receipt, review, return and approval — and keep the first submission time."], screen: ScreenReports },
  ];
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(chapters.length - 1, Math.max(0, Math.floor(v * chapters.length)))));
  const fill = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <section id="story" ref={ref} className="relative" style={{ height: `${chapters.length * 85}vh` }}>
      <div className="sticky top-0 flex h-svh items-center pt-16 lg:pt-0">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-5 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">{t("خمس علامات ثابتة", "Five stable tabs")}</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">{t("كل ما يحتاجه القرار، في مكانه.", "Everything a decision needs, in its place.")}</h2>
            <div className="relative mt-6 lg:mt-10 lg:ps-6">
              <div className="absolute inset-y-0 start-0 hidden w-[3px] rounded-full bg-line lg:block"><motion.div style={{ height: fill }} className="w-full rounded-full bg-primary" /></div>
              <ul className="flex flex-wrap gap-x-3 lg:block lg:space-y-2">
                {chapters.map((c, i) => {
                  const Icon = c.icon;
                  const on = i === active;
                  const [title, body] = lang === "ar" ? c.ar : c.en;
                  return (
                    <li key={i} className={cx(on && "basis-full lg:basis-auto")}>
                      <motion.div animate={{ opacity: on ? 1 : 0.45 }} className="py-1 lg:py-2">
                        <div className="flex items-center gap-3">
                          <motion.span animate={{ scale: on ? 1 : 0.85, backgroundColor: on ? "var(--primary)" : "var(--line)", color: on ? "#fff" : "var(--muted)" }} transition={spring} className="grid size-9 place-items-center rounded-xl">
                            <Icon className="size-[18px]" />
                          </motion.span>
                          <span className={cx("text-xl font-bold", !on && "hidden lg:inline")}>{title}</span>
                        </div>
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={softSpring}
                              className="overflow-hidden pt-1 text-sm leading-relaxed text-muted lg:ps-12 lg:text-base">{body}</motion.p>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <BrowserFrame>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={active} initial={{ opacity: 0, y: 30, scale: 0.97, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -30, scale: 0.97, filter: "blur(8px)" }} transition={softSpring} className="p-5">
                {chapters[active].screen(lang)}
              </motion.div>
            </AnimatePresence>
          </BrowserFrame>
        </div>
      </div>
    </section>
  );
}

function BrowserFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute -inset-8 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_28%,transparent),transparent)] blur-2xl" />
      <div className="card overflow-hidden !rounded-[28px]">
        <div className="flex items-center gap-2 border-b border-line bg-bg/60 px-4 py-3" dir="ltr">
          <span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" />
          <div className="mx-auto rounded-full bg-surface px-4 py-1 text-xs text-muted ring-1 ring-line">hadctrl.vercel.app/app</div>
        </div>
        <div className="relative h-[330px] overflow-hidden bg-bg sm:h-[420px]">{children}</div>
      </div>
    </div>
  );
}

const n = (v: number, lang: "ar" | "en") => new Intl.NumberFormat(lang === "ar" ? "ar-SA-u-nu-arab" : "en").format(v);
const L = (lang: "ar" | "en", ar: string, en: string) => (lang === "ar" ? ar : en);

function MiniStat({ label, value, tone = "var(--primary)" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="num mt-1 text-xl font-bold" style={{ color: tone }}>{value}</div>
    </div>
  );
}

function ScreenHome(lang: "ar" | "en") {
  return (
    <div className="space-y-3">
      <div className="card flex items-center gap-4 p-4">
        <Ring value={82} size={92} stroke={10} tone="info"><span className="num text-lg font-bold">{n(82, lang)}٪</span></Ring>
        <div className="flex-1">
          <div className="text-xs text-muted">{L(lang, "النتيجة المقاسة للمؤشرات", "Measured indicator score")}</div>
          <div className="text-2xl font-bold">{L(lang, "٧٨٪ · حكم مؤقت", "78% · Provisional")}</div>
          <div className="mt-2 h-2 rounded-full bg-line"><motion.div initial={{ width: 0 }} animate={{ width: "82%" }} transition={{ duration: 1 }} className="h-full rounded-full bg-primary" /></div>
          <div className="mt-1 text-[11px] text-muted">{L(lang, "تغطية البيانات ٨٢٪", "Data coverage 82%")}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label={L(lang, "المهام المكتملة", "Tasks completed")} value={`${n(34, lang)}/${n(41, lang)}`} />
        <MiniStat label={L(lang, "التقارير المستلمة", "Reports received")} value={`${n(11, lang)}/${n(14, lang)}`} />
        <MiniStat label={L(lang, "بانتظار اعتمادك", "Awaiting you")} value={n(5, lang)} tone="var(--warn)" />
      </div>
      {[["عائق عاجل يحتاج قرارًا", "Urgent blocker needs a decision", "var(--crit)"], ["تقرير بانتظار مراجعتك", "Report awaiting review", "var(--primary)"], ["تجاوز موعد التسليم", "Past the due date", "var(--warn)"]].map(([a, e, c], i) => (
        <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }} className="card flex items-center gap-3 p-3">
          <span className="h-8 w-1 rounded-full" style={{ background: c }} />
          <div className="text-sm font-semibold">{L(lang, a, e)}</div>
        </motion.div>
      ))}
    </div>
  );
}
function ScreenDepts(lang: "ar" | "en") {
  const depts = [["المختبر", "Laboratory", 82], ["الطوارئ", "Emergency", 64], ["التمريض", "Nursing", 91], ["الصيدلية", "Pharmacy", 73], ["الأشعة", "Radiology", 58], ["الجودة", "Quality", 95]] as const;
  return (
    <div className="grid grid-cols-2 gap-3">
      {depts.map(([a, e, v], i) => (
        <motion.div key={a} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: i * 0.05 }} className="card p-3">
          <div className="flex items-center justify-between"><span className="font-bold">{L(lang, a, e)}</span><Building2 className="size-4 text-primary" /></div>
          <div className="mt-2 flex gap-3 text-[11px] text-muted"><span>{L(lang, "مفتوحة", "Open")} {n(3 + i, lang)}</span><span className="text-warn">{L(lang, "متأخرة", "Overdue")} {n(i % 3, lang)}</span></div>
          <div className="mt-2 h-1.5 rounded-full bg-line"><motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.05 }} className="h-full rounded-full bg-primary" /></div>
        </motion.div>
      ))}
    </div>
  );
}
function ScreenPerf(lang: "ar" | "en") {
  const rows = [["زمن انتظار الطوارئ", "ER waiting time", "٣٨ د", "38 min", true], ["نسبة رضا المرضى", "Patient satisfaction", "٨٧٪", "87%", true], ["معدل إعادة الفحص", "Re-test rate", "—", "—", null], ["الالتزام بنظافة الأيدي", "Hand hygiene compliance", "٧٢٪", "72%", false]] as const;
  return (
    <div className="space-y-3">
      {rows.map(([a, e, va, ve, ok], i) => (
        <motion.div key={a} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="card flex items-center gap-3 p-3.5">
          <Activity className="size-5 text-primary" />
          <div className="flex-1"><div className="text-sm font-bold">{L(lang, a, e)}</div><div className="text-[11px] text-muted">{ok === null ? L(lang, "لم يُحدّث — ليس صفرًا", "Not updated — not zero") : L(lang, "قراءة معتمدة", "Approved reading")}</div></div>
          <span className="num text-lg font-bold" style={{ color: ok === null ? "var(--neutral)" : ok ? "var(--good)" : "var(--warn)" }}>{L(lang, va, ve)}</span>
        </motion.div>
      ))}
    </div>
  );
}
function ScreenExec(lang: "ar" | "en") {
  const steps = lang === "ar" ? ["مسندة", "مستلمة", "قيد التنفيذ", "مرفوعة", "مكتملة"] : ["Assigned", "Received", "Working", "Submitted", "Done"];
  return (
    <div className="space-y-3">
      <div className="card p-4">
        <div className="text-xs text-muted">{L(lang, "مهمة · المختبر", "Task · Laboratory")}</div>
        <div className="mt-1 text-lg font-bold">{L(lang, "تحديث إجراءات استلام العينات", "Update sample intake procedures")}</div>
        <div className="mt-4 flex gap-1">
          {steps.map((s, i) => (
            <div key={s} className="flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-line"><motion.div initial={{ scaleX: 0 }} animate={{ scaleX: i <= 3 ? 1 : 0 }} transition={{ delay: i * 0.15 }} style={{ transformOrigin: lang === "ar" ? "right" : "left" }} className="h-full bg-primary" /></div>
              <div className="mt-1 text-center text-[10px] text-muted">{s}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2"><span className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">{L(lang, "اعتماد", "Approve")}</span><span className="rounded-full px-4 py-2 text-sm font-semibold text-warn ring-1 ring-warn/40">{L(lang, "إعادة للاستكمال", "Return")}</span></div>
      </div>
      <div className="card flex items-center gap-3 p-3.5"><Trophy className="size-5 text-warn" /><div className="text-sm font-bold">{L(lang, "خفض زمن صرف الوصفات ٢٠٪", "Prescription time cut by 20%")}</div></div>
      <div className="card flex items-center gap-3 p-3.5"><PenLine className="size-5 text-primary" /><div className="text-sm">{L(lang, "اعتماد بتوقيع اليد", "Approved with a handwritten signature")}</div></div>
    </div>
  );
}
function ScreenReports(lang: "ar" | "en") {
  const rows = [["التقرير الشهري — الطوارئ", "Monthly — Emergency", "معتمد", "Approved", "var(--good)"], ["التقرير الشهري — المختبر", "Monthly — Laboratory", "بانتظار المراجعة", "Under review", "var(--primary)"], ["التقرير الشهري — الأشعة", "Monthly — Radiology", "معاد للاستكمال", "Returned", "var(--warn)"], ["التقرير الشهري — الصيدلية", "Monthly — Pharmacy", "لم يُسلّم", "Not submitted", "var(--neutral)"]] as const;
  return (
    <div className="card divide-y divide-line">
      {rows.map(([a, e, sa, se, c], i) => (
        <motion.div key={a} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }} className="flex items-center gap-3 p-3.5">
          <FileText className="size-5 text-muted" />
          <div className="flex-1 text-sm font-semibold">{L(lang, a, e)}</div>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ color: c, background: `color-mix(in srgb, ${c} 12%, transparent)` }}>{L(lang, sa, se)}</span>
        </motion.div>
      ))}
    </div>
  );
}

// MARK: Principles (bento)

function Principles() {
  const { t } = usePrefs();
  const items = [
    { icon: Gauge, span: "md:col-span-2", title: t("لا نتيجة بلا تغطية", "No score without coverage"), body: t("كل نتيجة إجمالية تُعرض مع نسبة تغطية البيانات وحكمها: غير كافية، مؤقتة، أو نهائية.", "Every aggregate score shows its data coverage and verdict: insufficient, provisional or final.") },
    { icon: ShieldCheck, span: "", title: t("صلاحيات على الخادم", "Server-side permissions"), body: t("الخادم يقرر ما تراه وما تعتمده — لا يُوثق بأي دور يختاره المتصفح.", "The server decides what you see and approve — never a role chosen by the browser.") },
    { icon: PenLine, span: "", title: t("توقيع بخط اليد", "Handwritten signature"), body: t("الاعتماد يُختم بتوقيعك بإصبعك أو بالفأرة، محفوظًا مع سجل التدقيق.", "Approvals are sealed with your finger or mouse signature, kept with the audit trail.") },
    { icon: Search, span: "", title: t("بحث يفهم العربية", "Search that understands Arabic"), body: t("أ وإ وآ، ى وي، ة وه — كلها تُطابق.", "Alef forms, yaa and taa marbuta variants all match.") },
    { icon: Bell, span: "", title: t("تنبيهات في وقتها", "Timely notifications"), body: t("ما يخصك فقط: إسناد، إعادة، اعتماد، واقتراب موعد.", "Only what concerns you: assignments, returns, approvals and due dates.") },
    { icon: Fingerprint, span: "md:col-span-2", title: t("قفل بالبصمة على iPhone", "Biometric lock on iPhone"), body: t("Face ID أو بصمة الإصبع على التطبيق، وجلسة آمنة بملفات تعريف محمية على الويب.", "Face ID or Touch ID in the app, and a secure cookie session on the web.") },
  ];
  return (
    <section id="principles" className="relative mx-auto max-w-6xl px-5 py-28">
      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={softSpring} className="mb-12 max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">{t("مبادئ لا تُساوَم", "Non-negotiable principles")}</p>
        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{t("أرقام يمكن الوثوق بها.", "Numbers you can trust.")}</h2>
      </motion.div>
      <div className="grid gap-4 md:grid-cols-4">
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <motion.div key={i} className={cx("card group relative overflow-hidden p-6", it.span)}
              initial={{ opacity: 0, y: 30, scale: 0.97 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }}
              transition={{ ...softSpring, delay: (i % 4) * 0.07 }} whileHover={{ y: -4 }}>
              <div className="absolute -end-10 -top-10 size-40 rounded-full bg-primary/10 blur-2xl transition-transform duration-500 group-hover:scale-150" />
              <div className="relative">
                <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"><Icon className="size-6" /></div>
                <h3 className="text-xl font-bold">{it.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{it.body}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

// MARK: Horizontal gallery driven by vertical scroll

function Gallery() {
  const { t, lang } = usePrefs();
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const dir = lang === "ar" ? 1 : -1;
  const x = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : `${dir * 62}%`]);
  const panels = [
    { img: "/img/corridor.jpg", title: t("من الممر إلى القرار", "From the corridor to the decision"), body: t("ما يحدث في الأقسام يصل إلى لوحة المدير في لحظته.", "What happens in departments reaches the director's board as it happens.") },
    { img: "/img/chevron.jpg", title: t("هوية المستشفى", "The hospital's identity"), body: t("ألوان الممرات وأشكالها في كل شاشة.", "The colors and chevrons of its corridors on every screen.") },
    { img: "/img/building.jpg", title: t("مستشفى واحد، مصدر واحد للحقيقة", "One hospital, one source of truth"), body: t("التطبيق والموقع يقرآن من الخادم نفسه.", "The app and the website read from the same server.") },
  ];
  return (
    <section ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden">
        <div className="mx-auto mb-8 w-full max-w-6xl px-5">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{t("مصمم لمستشفى الحديثة.", "Designed for Alhadithah Hospital.")}</h2>
        </div>
        <motion.div style={{ x }} className="flex gap-6 ps-5 md:ps-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))]">
          {panels.map((p, i) => (
            <GalleryPanel key={i} {...p} progress={scrollYProgress} index={i} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function GalleryPanel({ img, title, body, progress, index }: { img: string; title: string; body: string; progress: MotionValue<number>; index: number }) {
  const scale = useTransform(progress, [0, 1], [1.25 - index * 0.05, 1.05]);
  return (
    <div className="relative h-[58vh] w-[80vw] shrink-0 overflow-hidden rounded-[32px] shadow-card md:w-[56vw]">
      <motion.img src={img} alt="" style={{ scale }} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-8 text-white">
        <h3 className="text-3xl font-bold">{title}</h3>
        <p className="mt-2 max-w-lg text-white/80">{body}</p>
      </div>
    </div>
  );
}

// MARK: App + web

function TwoDoors({ signedIn }: { signedIn: boolean }) {
  const { t, lang } = usePrefs();
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <section id="doors" className="relative mx-auto max-w-6xl px-5 py-28">
      <div className="grid gap-6 md:grid-cols-2">
        {[
          { icon: Smartphone, title: t("تطبيق iPhone", "iPhone app"), body: t("أصلي بالكامل بـ SwiftUI، عربي أولًا، مع Face ID وتنبيهات وتوقيع باليد.", "Fully native SwiftUI, Arabic-first, with Face ID, notifications and handwritten signatures."), cta: null },
          { icon: Globe, title: t("الموقع", "The website"), body: t("نفس الحساب ونفس البيانات من أي متصفح — للمكتب وللشاشة الكبيرة.", "The same account and the same data from any browser — for the office and the big screen."), cta: signedIn ? "/app" : "/login" },
        ].map((d, i) => {
          const Icon = d.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 40, rotate: i ? 1.5 : -1.5 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true }} transition={{ ...softSpring, delay: i * 0.1 }}
              className="card relative overflow-hidden p-8">
              <div className="chevron-bg absolute inset-0 opacity-60" />
              <div className="relative">
                <Icon className="size-10 text-primary" />
                <h3 className="mt-5 text-3xl font-bold">{d.title}</h3>
                <p className="mt-3 text-lg leading-relaxed text-muted">{d.body}</p>
                {d.cta && (
                  <Link href={d.cta} className="group mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-white">
                    {signedIn ? t("افتح لوحة التحكم", "Open the dashboard") : t("تسجيل الدخول", "Sign in")}
                    <Arrow className="size-4 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                  </Link>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

function Footer() {
  const { t } = usePrefs();
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo.svg" alt={t("شعار مستشفى الحديثة العام", "Alhadithah General Hospital logo")} className="h-14 w-auto dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-white.svg" alt={t("شعار مستشفى الحديثة العام", "Alhadithah General Hospital logo")} className="hidden h-14 w-auto dark:block" />
          <div><div className="font-bold">HadCtrl</div><div className="text-sm text-muted">{t("مستشفى الحديثة العام · تجمع الجوف الصحي", "Alhadithah General Hospital · AlJouf Health Cluster")}</div></div>
        </div>
        <div className="flex items-center gap-4"><PrefToggles /><span className="text-sm text-muted">© {new Date().getFullYear()}</span></div>
      </div>
    </footer>
  );
}
