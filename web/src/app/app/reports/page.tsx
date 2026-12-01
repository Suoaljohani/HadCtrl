"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, FileText } from "lucide-react";
import * as api from "@/lib/api";
import { reportStatusTitle, reportStatusTone, type ReportStatus } from "@/lib/domain";
import { fmtDate, fmtDateTime, periodTitle } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Badge, Button, Card, CardLink, CountUp, EmptyState, PageHeader, SkeletonList, cx, spring } from "@/components/ui";

const GROUPS: { key: string; ar: string; en: string; statuses: ReportStatus[] }[] = [
  { key: "review", ar: "بانتظار المراجعة", en: "Awaiting review", statuses: ["submitted", "under_review"] },
  { key: "pending", ar: "لم تُسلّم أو معادة", en: "Not submitted or returned", statuses: ["not_submitted", "returned"] },
  { key: "done", ar: "معتمدة أو معفاة", en: "Approved or waived", statuses: ["approved", "waived"] },
];

export default function ReportsPage() {
  const { t, lang } = usePrefs();
  const { period, deptName } = useSession();
  const data = useAsync(() => (period ? api.reports(period.id) : Promise.resolve([])), [period?.id]);
  const [group, setGroup] = useState<string | null>(null);
  const list = data.data ?? [];
  const counts = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g.key, list.filter((r) => g.statuses.includes(r.status)).length])), [list]);
  const onTime = list.filter((r) => r.first_submitted_at && r.first_submitted_at <= r.due_at).length;
  const submitted = list.filter((r) => r.first_submitted_at).length;
  const shown = group ? list.filter((r) => GROUPS.find((g) => g.key === group)!.statuses.includes(r.status)) : list;

  return (
    <div>
      <PageHeader title={t("التقارير الدورية", "Recurring reports")} subtitle={period ? periodTitle(period, lang) : undefined} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {GROUPS.map((g, i) => (
          <motion.button key={g.key} onClick={() => setGroup(group === g.key ? null : g.key)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.05 }}
            className={cx("card p-5 text-start transition-shadow", group === g.key && "ring-2 ring-primary")}>
            <div className="text-sm font-semibold text-muted">{t(g.ar, g.en)}</div>
            <div className="mt-2 text-3xl font-bold"><CountUp value={data.data ? counts[g.key] : null} /></div>
          </motion.button>
        ))}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.15 }} className="card p-5">
          <div className="text-sm font-semibold text-muted">{t("سُلّمت في الموعد", "Submitted on time")}</div>
          <div className="mt-2 flex items-baseline gap-1 text-3xl font-bold"><CountUp value={data.data ? onTime : null} /><span className="text-base text-muted">/ <CountUp value={data.data ? submitted : null} /></span></div>
          <div className="text-xs text-muted">{t("بحسب أول وقت تسليم", "By first submission time")}</div>
        </motion.div>
      </div>

      {!period ? <EmptyState icon={<CalendarClock className="size-7" />} title={t("لا توجد فترة", "No period")} /> :
        data.status === "loading" && !data.data ? <SkeletonList /> :
        data.status === "error" ? <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل التقارير", "Couldn't load reports")} action={<Button onClick={() => data.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} /> :
        !shown.length ? <EmptyState icon={<FileText className="size-7" />} title={t("لا تقارير هنا", "No reports here")} /> : (
          <div className="grid grid-cols-1 gap-3">
            {shown.map((r, i) => {
              const late = !r.first_submitted_at && r.due_at < new Date().toISOString() && r.status === "not_submitted";
              return (
                <motion.div key={r.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: Math.min(i, 12) * 0.03 }}>
                  <CardLink href={`/app/reports/${r.id}`} className="flex items-center gap-4 p-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">{r.status === "approved" ? <CheckCircle2 className="size-5" /> : <FileText className="size-5" />}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{r.templateName}</div>
                      <div className="flex flex-wrap gap-x-3 text-xs text-muted">
                        <span>{deptName(r.department_id)}</span>
                        <span className={cx(late && "font-semibold text-crit")}>{t("الاستحقاق", "Due")} {fmtDate(r.due_at, lang)}</span>
                        {r.first_submitted_at && <span>{t("أول تسليم", "First submitted")} {fmtDateTime(r.first_submitted_at, lang)}</span>}
                      </div>
                    </div>
                    <Badge tone={reportStatusTone(r.status)}>{t(...reportStatusTitle[r.status])}</Badge>
                  </CardLink>
                </motion.div>
              );
            })}
          </div>
        )}
      <Card className="mt-6 p-4 text-sm text-muted">{t("الاستلام لا يعني الاعتماد: «مُسلّم» يعني أن القسم أرسل التقرير، و«معتمد» يعني أن المدير راجعه واعتمده.", "Received is not approved: “Received” means the department sent it; “Approved” means the director reviewed and approved it.")}</Card>
    </div>
  );
}
