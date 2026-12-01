"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Gauge, Target } from "lucide-react";
import * as api from "@/lib/api";
import {
  canSubmitReading, goalLifecycleTitle, goalTone, indicatorMeetsTarget, isDirector, measurementStatusTitle, memberOf, readingActual, type IndicatorRow,
} from "@/lib/domain";
import { fmtDate, fmtNumber } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { DecisionBar } from "@/components/Decision";
import ReadingButton from "@/components/ReadingDialog";
import { Badge, Button, Card, CardLink, EmptyState, PageHeader, Segmented, SkeletonList, cx, spring } from "@/components/ui";

export default function PerformancePage() { return <Suspense><Performance /></Suspense>; }

function Performance() {
  const { t } = usePrefs();
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "indicators" ? "indicators" : "goals";
  return (
    <div>
      <PageHeader title={t("الأداء", "Performance")} subtitle={t("الأهداف والمؤشرات", "Goals and indicators")} />
      <div className="mb-5">
        <Segmented id="perf" value={tab} onChange={(v) => router.replace(v === "goals" ? "/app/performance" : "/app/performance?tab=indicators")}
          options={[{ value: "goals", label: t("الأهداف", "Goals") }, { value: "indicators", label: t("المؤشرات", "Indicators") }]} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={spring}>
          {tab === "goals" ? <Goals /> : <Indicators />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Goals() {
  const { t, lang } = usePrefs();
  const { deptName } = useSession();
  const data = useAsync(() => api.goals(), []);
  const [showClosed, setShowClosed] = useState(false);
  const list = (data.data ?? []).filter((g) => showClosed || !["completed", "cancelled", "archived"].includes(g.lifecycle));
  if (data.status === "loading" && !data.data) return <SkeletonList />;
  if (data.status === "error") return <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل الأهداف", "Couldn't load goals")} action={<Button onClick={() => data.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} />;
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} className="accent-[var(--primary)]" />{t("إظهار المكتملة والملغاة", "Show completed and cancelled")}</label>
      {!list.length ? <EmptyState icon={<Target className="size-7" />} title={t("لا أهداف", "No goals")} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g, i) => {
            const start = g.start_at ? new Date(g.start_at).getTime() : null;
            const end = g.due_at ? new Date(g.due_at).getTime() : null;
            const elapsed = start && end && end > start ? Math.max(0, Math.min(100, ((Date.now() - start) / (end - start)) * 100)) : null;
            return (
              <motion.div key={g.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: Math.min(i, 9) * 0.04 }}>
                <CardLink href={`/app/performance/goals/${g.id}`} className="flex h-full flex-col gap-3 p-5">
                  <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Target className="size-5" /></span><Badge tone={goalTone(g.lifecycle)}>{t(...goalLifecycleTitle[g.lifecycle])}</Badge></div>
                  <div className="text-lg font-bold leading-snug">{g.title}</div>
                  <div className="text-xs text-muted">{deptName(g.department_id)}</div>
                  {elapsed != null && (
                    <div className="mt-auto">
                      <div className="mb-1 flex justify-between text-xs text-muted"><span>{t("الزمن المنقضي", "Time elapsed")}</span><span>{fmtDate(g.due_at, lang)}</span></div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-line"><motion.div initial={{ width: 0 }} animate={{ width: `${elapsed}%` }} transition={{ duration: 0.9, delay: 0.2 }} className="h-full rounded-full bg-primary/60" /></div>
                    </div>
                  )}
                </CardLink>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Indicators() {
  const { t, lang } = usePrefs();
  const { period, deptName, user } = useSession();
  const data = useAsync(() => (period ? api.indicators(period) : Promise.resolve([] as IndicatorRow[])), [period?.id]);
  const [dept, setDept] = useState<string>("");
  const list = useMemo(() => (data.data ?? []).filter((r) => !dept || r.department_id === dept), [data.data, dept]);
  const depts = useMemo(() => [...new Set((data.data ?? []).map((r) => r.department_id))], [data.data]);
  if (data.status === "loading" && !data.data) return <SkeletonList />;
  if (data.status === "error") return <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل المؤشرات", "Couldn't load indicators")} action={<Button onClick={() => data.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} />;
  const all = data.data ?? [];
  const updated = all.filter((r) => r.approved).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-full bg-surface px-4 py-2 text-sm font-semibold ring-1 ring-line">
          <option value="">{t("كل الأقسام", "All departments")}</option>
          {depts.map((d) => <option key={d} value={d}>{deptName(d)}</option>)}
        </select>
        <span className="text-sm text-muted">{t(`${fmtNumber(updated, lang)} من ${fmtNumber(all.length, lang)} بقراءة معتمدة`, `${updated} of ${all.length} with an approved reading`)}</span>
      </div>
      {!list.length ? <EmptyState icon={<Gauge className="size-7" />} title={t("لا مؤشرات", "No indicators")} /> : (
        <Card className="divide-y divide-line overflow-hidden">
          {list.map((r, i) => {
            const v = r.version;
            const ratio = v?.measurement_type === "ratio";
            const actual = readingActual(r.approved, ratio);
            const meets = indicatorMeetsTarget(r);
            const unit = ratio ? "%" : v?.unit ?? "";
            const canDecide = isDirector(user) && !memberOf(user, r.department_id) && !!r.pending && r.pending.entered_by !== user.userId;
            return (
              <motion.div key={r.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 8) * 0.03 }} className="flex flex-wrap items-center gap-4 p-4">
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-2xl", meets == null ? "bg-neutral/10 text-neutral" : meets ? "bg-good/12 text-good" : "bg-warn/12 text-warn")}>
                  {v?.direction === "lower_is_better" ? <ArrowDownRight className="size-5" /> : <ArrowUpRight className="size-5" />}
                </span>
                <div className="min-w-[180px] flex-1">
                  <div className="font-bold">{r.title}</div>
                  <div className="text-xs text-muted"><span dir="ltr">{r.code}</span> · {deptName(r.department_id)}</div>
                </div>
                <div className="text-end">
                  <div className="num text-xl font-bold">{actual == null ? "—" : `${fmtNumber(actual, lang, 1)}${unit === "%" ? (lang === "ar" ? "٪" : "%") : ` ${unit}`}`}</div>
                  <div className="text-xs text-muted">
                    {r.approved?.not_applicable_reason ? t("لا ينطبق", "Not applicable") : actual == null ? t("لم يُحدّث — ليس صفرًا", "Not updated — not zero") : `${t("المستهدف", "Target")} ${v?.target == null ? "—" : fmtNumber(v.target, lang, 1)}`}
                  </div>
                </div>
                {r.pending && <Badge tone="info">{t(...measurementStatusTitle.submitted)}</Badge>}
                {period && canSubmitReading(r, user, period.state) && <ReadingButton row={r} period={period} onDone={() => data.reload()} />}
                {canDecide && r.pending && (
                  <DecisionBar onDone={() => data.reload()} options={[
                    { id: "a", label: t("اعتماد القراءة", "Approve reading"), variant: "primary", signature: { entityType: "measurement", entityId: r.pending.id, purpose: "approve" },
                      run: (note, rid) => api.decideMeasurement({ measurementId: r.pending!.id, approve: true, version: r.pending!.version, note, requestId: rid }) },
                    { id: "r", label: t("إعادة", "Return"), needsNote: true,
                      run: (note, rid) => api.decideMeasurement({ measurementId: r.pending!.id, approve: false, version: r.pending!.version, note, requestId: rid }) },
                  ]} />
                )}
              </motion.div>
            );
          })}
        </Card>
      )}
      <p className="text-sm text-muted">{t("لا تُحسب أي قراءة قبل اعتمادها، ولا تُجمع مؤشرات بوحدات مختلفة في متوسط واحد.", "No reading counts before approval, and indicators with different units are never averaged together.")}</p>
    </div>
  );
}
