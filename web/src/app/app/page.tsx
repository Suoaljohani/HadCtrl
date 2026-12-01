"use client";
import { AnimatePresence, motion, Reorder, useReducedMotion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle, Building2, CheckCircle2, ChevronLeft, Clock, Download, Eye, EyeOff, FileText, GripVertical, Inbox, ListChecks,
  RefreshCw, SlidersHorizontal, Target, Trophy, Gauge,
} from "lucide-react";
import * as api from "@/lib/api";
import { isDirector, verdictTitle, verdictTone, type Snapshot } from "@/lib/domain";
import { fmtDateTime, fmtPercent, fmtRelative, periodTitle } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Badge, Button, Card, CardLink, CountUp, EmptyState, Progress, Reveal, Ring, SectionTitle, SkeletonCards, Stagger, StaggerItem, cx, spring } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";

type Module = "decisions" | "pulse" | "readings" | "departments";
const LAYOUT_KEY = "hc.web.dashboard";
const DEFAULT_ORDER: Module[] = ["pulse", "decisions", "readings", "departments"];

function useLayout() {
  const [order, setOrder] = useState<Module[]>(DEFAULT_ORDER);
  const [hidden, setHidden] = useState<Module[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
      if (raw) {
        const v = JSON.parse(raw) as { order: Module[]; hidden: Module[] };
        const known = v.order.filter((m) => DEFAULT_ORDER.includes(m));
        setOrder([...known, ...DEFAULT_ORDER.filter((m) => !known.includes(m))]);
        setHidden(v.hidden.filter((m) => m !== "decisions"));
      }
    } catch { /* default layout */ }
  }, []);
  const save = (o: Module[], h: Module[]) => {
    setOrder(o); setHidden(h);
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify({ order: o, hidden: h })); } catch { /* ignore */ }
  };
  return { order, hidden, save };
}

export default function DashboardPage() {
  const { t, lang } = usePrefs();
  const { user, period, deptName } = useSession();
  const snap = useAsync(() => (period ? api.dashboard(period.id) : Promise.resolve(null)), [period?.id]);
  const layout = useLayout();
  const [customizing, setCustomizing] = useState(false);
  const director = isDirector(user);

  const visible = layout.order.filter((m) => !layout.hidden.includes(m));

  return (
    <div className="space-y-6">
      <Hero snapshot={snap.data ?? null} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          {snap.data && <>{t("آخر تحديث", "Updated")} {fmtRelative(snap.data.generated_at, lang)}</>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => snap.reload()} aria-label={t("تحديث", "Refresh")}>
            <RefreshCw className={cx("size-4", snap.status === "loading" && "animate-spin")} />{t("تحديث", "Refresh")}
          </Button>
          {snap.data && period && (
            <Button variant="secondary" onClick={() => exportSnapshot(snap.data!, periodTitle(period, lang), user.organizationName, deptName, t)}>
              <Download className="size-4" />{t("تصدير CSV", "Export CSV")}
            </Button>
          )}
          {director && (
            <Button variant={customizing ? "primary" : "secondary"} onClick={() => setCustomizing((c) => !c)}>
              <SlidersHorizontal className="size-4" />{t("تخصيص", "Customize")}
            </Button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {customizing && <Customizer order={layout.order} hidden={layout.hidden} onChange={layout.save} />}
      </AnimatePresence>

      {!period ? (
        <EmptyState icon={<Clock className="size-7" />} title={t("لا توجد فترة تقارير بعد", "No reporting period yet")} message={t("ستظهر المؤشرات بعد أن يفتح مسؤول النظام أول فترة.", "Figures appear once the admin opens the first period.")} />
      ) : snap.status === "error" && !snap.data ? (
        <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل اللوحة", "Couldn't load the dashboard")}
          message={snap.error instanceof api.ApiError ? t(...snap.error.title) : undefined}
          action={<Button onClick={() => snap.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} />
      ) : !snap.data ? (
        <SkeletonCards n={4} />
      ) : (
        <motion.div layout className="space-y-8">
          {visible.map((m) => (
            <motion.section key={m} layout transition={spring}>
              {m === "pulse" && <Pulse s={snap.data!} />}
              {m === "decisions" && <Decisions s={snap.data!} />}
              {m === "readings" && <Readings s={snap.data!} />}
              {m === "departments" && <Departments s={snap.data!} />}
            </motion.section>
          ))}
        </motion.div>
      )}
    </div>
  );
}

function Hero({ snapshot }: { snapshot: Snapshot | null }) {
  const { t, lang } = usePrefs();
  const { user, period } = useSession();
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 120]);
  const scale = useTransform(scrollY, [0, 400], [1.05, reduce ? 1.05 : 1.2]);
  const opacity = useTransform(scrollY, [0, 300], [1, 0.35]);
  const hour = Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Riyadh" }).format(new Date()));
  const greet = hour < 12 ? t("صباح الخير", "Good morning") : t("مساء الخير", "Good evening");
  const awaiting = snapshot?.readings.awaiting_my_decision ?? null;
  return (
    <div className="relative h-56 overflow-hidden rounded-[30px] bg-[#0b1d22] sm:h-64">
      <motion.img src="/img/building.jpg" alt="" style={{ y, scale }} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b1d22]/90 via-[#0b1d22]/45 to-transparent ltr:bg-gradient-to-tr rtl:bg-gradient-to-tl" />
      <motion.div style={{ opacity }} className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 text-white sm:p-8">
        <div>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-white/75">{greet}{lang === "ar" ? "،" : ","}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-3xl font-bold sm:text-4xl">{user.displayName}</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }} className="mt-1 text-sm text-white/70">
            {user.organizationName}{period ? ` · ${periodTitle(period, lang)}` : ""}
          </motion.p>
        </div>
        {awaiting != null && awaiting > 0 && (
          <motion.a href="#decisions" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.2 }}
            className="hidden items-center gap-3 rounded-2xl bg-white/12 px-4 py-3 ring-1 ring-white/25 backdrop-blur-xl hover:bg-white/20 sm:flex">
            <Inbox className="size-5" />
            <span><span className="num block text-2xl font-bold leading-none"><CountUp value={awaiting} /></span><span className="text-xs text-white/75">{t("بانتظار قرارك", "Awaiting your decision")}</span></span>
          </motion.a>
        )}
      </motion.div>
    </div>
  );
}

function Customizer({ order, hidden, onChange }: { order: Module[]; hidden: Module[]; onChange: (o: Module[], h: Module[]) => void }) {
  const { t } = usePrefs();
  const label: Record<Module, string> = {
    pulse: t("نبض الأداء والتغطية", "Performance pulse & coverage"),
    decisions: t("ما ينتظر قرارك", "Awaiting your decision"),
    readings: t("قراءات الفترة", "Period readings"),
    departments: t("الأقسام", "Departments"),
  };
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <Card className="p-5">
        <h3 className="font-bold">{t("رتّب أقسام اللوحة واسحبها", "Drag to reorder the dashboard")}</h3>
        <p className="mb-4 text-sm text-muted">{t("يُحفظ الترتيب على هذا المتصفح. «ما ينتظر قرارك» لا يمكن إخفاؤه.", "Saved in this browser. “Awaiting your decision” can't be hidden.")}</p>
        <Reorder.Group axis="y" values={order} onReorder={(o) => onChange(o, hidden)} className="space-y-2">
          {order.map((m) => {
            const off = hidden.includes(m);
            return (
              <Reorder.Item key={m} value={m} className="flex cursor-grab items-center gap-3 rounded-2xl bg-bg px-4 py-3 ring-1 ring-line active:cursor-grabbing" whileDrag={{ scale: 1.02, boxShadow: "0 12px 30px rgb(0 0 0 / .15)" }}>
                <GripVertical className="size-4 text-muted" />
                <span className={cx("flex-1 font-semibold", off && "text-muted line-through")}>{label[m]}</span>
                {m !== "decisions" && (
                  <button onClick={() => onChange(order, off ? hidden.filter((h) => h !== m) : [...hidden, m])} className="grid size-8 place-items-center rounded-full hover:bg-line/60" aria-label={off ? t("إظهار", "Show") : t("إخفاء", "Hide")}>
                    {off ? <EyeOff className="size-4 text-muted" /> : <Eye className="size-4 text-primary" />}
                  </button>
                )}
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      </Card>
    </motion.div>
  );
}

function Pulse({ s }: { s: Snapshot }) {
  const { t, lang } = usePrefs();
  const c = s.coverage;
  const tone = verdictTone[c.verdict];
  const score = c.verdict === "insufficient_data" ? null : c.measured_score;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <Reveal>
        <Card className="relative h-full overflow-hidden p-6">
          <div className="chevron-bg absolute inset-0 opacity-40" />
          <div className="relative flex flex-wrap items-center gap-6">
            <Ring value={score} size={150} stroke={13} tone={tone === "neutral" ? "neutral" : "info"}>
              <div>
                <div className="text-3xl font-bold">{score == null ? "—" : <CountUp value={score} suffix={lang === "ar" ? "٪" : "%"} />}</div>
                <div className="text-[11px] text-muted">{t("النتيجة المقاسة", "Measured score")}</div>
              </div>
            </Ring>
            <div className="min-w-[200px] flex-1 space-y-3">
              <div className="text-sm text-muted">{t("نتيجة المؤشرات للفترة", "Indicator score for the period")}</div>
              <Badge tone={tone} className="text-sm">{t(...verdictTitle[c.verdict])}</Badge>
              {score == null && <p className="text-sm text-muted">{t("لا حكم إجمالي — التغطية أقل من الحد الأدنى.", "No overall verdict — coverage is below the minimum.")}</p>}
              <div>
                <div className="mb-1 flex justify-between text-sm"><span className="text-muted">{t("تغطية البيانات", "Data coverage")}</span><span className="num font-bold">{fmtPercent(c.coverage_pct, lang)}</span></div>
                <Progress value={c.coverage_pct} tone={c.coverage_pct >= 100 ? "good" : c.coverage_pct >= 80 ? "warn" : "neutral"} />
              </div>
            </div>
          </div>
        </Card>
      </Reveal>
      <Reveal delay={0.06}>
        <Card className="grid h-full grid-cols-2 gap-px overflow-hidden bg-line p-0">
          {[
            { icon: Inbox, label: t("بانتظار قرارك", "Awaiting your decision"), v: s.readings.awaiting_my_decision, tone: "text-warn" },
            { icon: Trophy, label: t("المنجزات المعتمدة", "Approved achievements"), v: s.readings.achievements_approved, tone: "text-good" },
            { icon: ListChecks, label: t("مهام مفتوحة", "Open tasks"), v: s.departments.reduce((a, d) => a + d.open_tasks, 0), tone: "text-primary" },
            { icon: AlertTriangle, label: t("مهام متأخرة", "Overdue tasks"), v: s.departments.reduce((a, d) => a + d.overdue_tasks, 0), tone: "text-crit" },
          ].map((x, i) => (
            <div key={i} className="bg-surface p-5">
              <x.icon className={cx("size-5", x.tone)} />
              <div className="mt-3 text-3xl font-bold"><CountUp value={x.v} /></div>
              <div className="text-sm text-muted">{x.label}</div>
            </div>
          ))}
        </Card>
      </Reveal>
    </div>
  );
}

const ACTION_META: Record<string, { icon: typeof Clock; tone: string; ar: string; en: string }> = {
  urgent_blocker: { icon: AlertTriangle, tone: "var(--crit)", ar: "عائق عاجل يحتاج قرارًا", en: "Urgent blocker needs a decision" },
  overdue: { icon: Clock, tone: "var(--warn)", ar: "تجاوز موعد التسليم", en: "Past the due date" },
  ready_for_approval: { icon: CheckCircle2, tone: "var(--primary)", ar: "بانتظار اعتمادك", en: "Awaiting your approval" },
  due_soon: { icon: Clock, tone: "var(--neutral)", ar: "يستحق خلال ثلاثة أيام", en: "Due within three days" },
};

function Decisions({ s }: { s: Snapshot }) {
  const { t, lang } = usePrefs();
  const { deptName } = useSession();
  return (
    <div id="decisions" className="scroll-mt-24">
      <SectionTitle icon={Inbox} title={t("ما ينتظر قرارك", "Awaiting your decision")} count={s.actions.length} />
      {!s.actions.length ? (
        <Card className="flex items-center gap-4 p-6">
          <CheckCircle2 className="size-8 text-good" />
          <div><div className="font-bold">{t("لا شيء ينتظرك الآن", "Nothing is waiting on you")}</div><div className="text-sm text-muted">{t("ستظهر هنا العوائق والاعتمادات والتأخيرات.", "Blockers, approvals and delays will appear here.")}</div></div>
        </Card>
      ) : (
        <Stagger className="grid gap-3 md:grid-cols-2">
          {s.actions.map((a) => {
            const meta = ACTION_META[a.kind] ?? ACTION_META.due_soon;
            const isReport = a.entity_type === "report";
            const Icon = meta.icon;
            const reason = a.kind === "ready_for_approval" && isReport ? t("تقرير بانتظار مراجعتك", "Report awaiting your review") : t(meta.ar, meta.en);
            return (
              <StaggerItem key={a.kind + a.entity_id}>
                <CardLink href={isReport ? `/app/reports/${a.entity_id}` : `/app/execution/tasks/${a.entity_id}`} className="flex items-center gap-4 p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ color: meta.tone, background: `color-mix(in srgb, ${meta.tone} 13%, transparent)` }}><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{a.title ?? (isReport ? t("تقرير دوري", "Recurring report") : "—")}</div>
                    <div className="truncate text-sm text-muted">{deptName(a.department_id)}</div>
                    <div className="text-xs font-semibold" style={{ color: meta.tone }}>{reason}{a.due_at ? ` · ${fmtDateTime(a.due_at, lang)}` : ""}</div>
                  </div>
                  <ChevronLeft className="size-5 text-muted ltr:rotate-180" />
                </CardLink>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}

function Readings({ s }: { s: Snapshot }) {
  const { t } = usePrefs();
  const r = s.readings;
  const items = [
    { icon: Target, label: t("المستهدفات المحققة", "Targets achieved"), v: r.goals_achieved, href: "/app/performance" },
    { icon: Gauge, label: t("المؤشرات المحدّثة", "Indicators updated"), v: r.indicators_updated, href: "/app/performance?tab=indicators" },
    { icon: FileText, label: t("التقارير المستلمة", "Reports received"), v: r.reports_received, href: "/app/reports" },
    { icon: ListChecks, label: t("المهام المكتملة", "Tasks completed"), v: r.tasks_completed, href: "/app/execution" },
  ];
  return (
    <div>
      <SectionTitle icon={Gauge} title={t("قراءات الفترة", "Period readings")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((x, i) => {
          const pct = x.v.denominator > 0 ? (x.v.numerator / x.v.denominator) * 100 : null;
          return (
            <Reveal key={i} delay={i * 0.05}>
              <CardLink href={x.href} className="p-5">
                <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted">{x.label}</span><x.icon className="size-5 text-primary" /></div>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold"><CountUp value={x.v.numerator} /></span>
                  <span className="text-muted">/ <CountUp value={x.v.denominator} /></span>
                </div>
                <Progress className="mt-4" value={pct} tone={pct != null && pct >= 80 ? "good" : "info"} />
                {x.v.denominator === 0 && <div className="mt-2 text-xs text-muted">{t("لا شيء مطلوب في هذه الفترة", "Nothing required this period")}</div>}
              </CardLink>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

function Departments({ s }: { s: Snapshot }) {
  const { t } = usePrefs();
  const list = [...s.departments].sort((a, b) => b.overdue_tasks - a.overdue_tasks || b.reports_pending - a.reports_pending);
  return (
    <div>
      <SectionTitle icon={Building2} title={t("نبض الأقسام", "Department pulse")} count={list.length} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((d, i) => (
          <Reveal key={d.department_id} delay={(i % 3) * 0.05}>
            <CardLink href={`/app/departments/${d.department_id}`} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div><div className="text-lg font-bold">{d.name_ar}</div><div className="text-xs text-muted" dir="ltr">{d.code}</div></div>
                {d.overdue_tasks > 0 ? <Badge tone="warn">{t("متأخرات", "Overdue")}</Badge> : <Badge tone="good">{t("في المسار", "On track")}</Badge>}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Mini label={t("مفتوحة", "Open")} v={d.open_tasks} />
                <Mini label={t("متأخرة", "Overdue")} v={d.overdue_tasks} warn={d.overdue_tasks > 0} />
                <Mini label={t("تقارير", "Reports")} v={d.reports_pending} />
              </div>
            </CardLink>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function Mini({ label, v, warn }: { label: string; v: number; warn?: boolean }) {
  return (
    <div className="rounded-2xl bg-bg py-2.5">
      <div className={cx("text-xl font-bold", warn && "text-warn")}><CountUp value={v} /></div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  );
}

function exportSnapshot(s: Snapshot, period: string, org: string, deptName: (id: string) => string, t: (a: string, e: string) => string) {
  const final = s.coverage.verdict === "final";
  const r = s.readings;
  const ratio = (x: { numerator: number; denominator: number }) => `${x.numerator} / ${x.denominator}`;
  downloadCsv(`HadCtrl-${period}.csv`, [
    [t("ملخص الأداء والتنفيذ", "Performance and execution summary")],
    [t("المستشفى", "Hospital"), org],
    [t("الفترة", "Period"), period],
    [t("وقت الإنشاء", "Generated"), new Date().toISOString()],
    [t("حالة البيانات", "Data status"), final ? t("بيانات معتمدة لفترة مكتملة", "Approved data for a completed period") : `${t("مسودة / بيانات غير نهائية", "Draft / not final")} — ${t(...verdictTitle[s.coverage.verdict])}`],
    [],
    [t("النتيجة المقاسة للمؤشرات", "Measured indicator score"), s.coverage.verdict === "insufficient_data" || s.coverage.measured_score == null ? t("لا حكم إجمالي", "No overall verdict") : `${s.coverage.measured_score}%`],
    [t("تغطية البيانات", "Data coverage"), `${s.coverage.coverage_pct}%`],
    [t("المستهدفات المحققة", "Targets achieved"), ratio(r.goals_achieved)],
    [t("المؤشرات المحدّثة", "Indicators updated"), ratio(r.indicators_updated)],
    [t("التقارير المستلمة", "Reports received"), ratio(r.reports_received)],
    [t("المهام المكتملة", "Tasks completed"), ratio(r.tasks_completed)],
    [t("المنجزات المعتمدة", "Approved achievements"), String(r.achievements_approved)],
    [],
    [t("الأقسام", "Departments")],
    [t("القسم", "Department"), t("مهام مفتوحة", "Open tasks"), t("مهام متأخرة", "Overdue tasks"), t("تقارير مستحقة", "Reports due")],
    ...s.departments.map((d) => [deptName(d.department_id) || d.name_ar, String(d.open_tasks), String(d.overdue_tasks), String(d.reports_pending)]),
    ]);
}
