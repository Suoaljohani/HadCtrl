"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Building2, CalendarClock, FileText, MessageSquare, Send, Smartphone } from "lucide-react";
import * as api from "@/lib/api";
import { canDecideReport, canEditReport, canSubmitReport, reportLifecycleStep, reportLifecycleTitles, reportStatusTitle, reportStatusTone } from "@/lib/domain";
import { fmtDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { DecisionBar } from "@/components/Decision";
import ReportEditor from "@/components/ReportEditor";
import { Badge, Card, DetailSkeleton, EmptyState, Fact, LifecycleTrack, Reveal, cx, spring } from "@/components/ui";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = usePrefs();
  const { user, deptName } = useSession();
  const data = useAsync(() => api.report(id), [id]);
  const [revIdx, setRevIdx] = useState(0);

  if (data.status === "loading" && !data.data) return <DetailSkeleton />;
  if (!data.data) return <EmptyState icon={<FileText className="size-7" />} title={t("التقرير غير متاح لك", "This report isn't available to you")} />;
  const { report: r, templateName, fields, revisions, reviews, names } = data.data;
  const submittedRevs = revisions.filter((v) => v.state !== "draft");
  const rev = submittedRevs[revIdx] ?? null;
  const latest = submittedRevs[0];
  const decide = canDecideReport(r, user) && latest && r.latest_revision_id;
  const onTime = r.first_submitted_at ? r.first_submitted_at <= r.due_at : null;
  const editable = canEditReport(r, user);
  const draftRev = revisions.find((v) => v.state === "draft") ?? null;

  return (
    <div className="space-y-6">
      <Link href="/app/reports" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("التقارير", "Reports")}</Link>
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={reportStatusTone(r.status)}>{t(...reportStatusTitle[r.status])}</Badge>
          {onTime != null && <Badge tone={onTime ? "good" : "warn"}>{onTime ? t("سُلّم في الموعد", "On time") : t("سُلّم متأخرًا", "Submitted late")}</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{templateName}</h1>
        <p className="text-muted">{deptName(r.department_id)}</p>
        <div className="mt-6"><LifecycleTrack steps={reportLifecycleTitles} current={reportLifecycleStep(r.status)} /></div>
        {r.waiver_reason && <p className="mt-4 rounded-xl bg-bg px-4 py-3 text-sm">{t("سبب الإعفاء: ", "Waiver reason: ")}{r.waiver_reason}</p>}
        {decide && (
          <div className="mt-6">
            <DecisionBar onDone={() => data.reload()} options={[
              { id: "approved", label: t("اعتماد التقرير", "Approve report"), variant: "primary", signature: { entityType: "report", entityId: r.id, purpose: "approve" },
                run: (note, rid) => api.decideReport({ reportId: r.id, revisionId: r.latest_revision_id!, decision: "approved", version: r.version, note, requestId: rid }) },
              { id: "returned", label: t("إعادة للاستكمال", "Return for completion"), needsNote: true,
                run: (note, rid) => api.decideReport({ reportId: r.id, revisionId: r.latest_revision_id!, decision: "returned", version: r.version, note, requestId: rid }) },
            ]} />
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {editable && (
            <Reveal>
              <ReportEditor key={draftRev?.id ?? "new"} report={r} fields={fields} draft={draftRev} previous={latest ?? null}
                canSubmit={canSubmitReport(r, user)} onChanged={() => data.reload()} />
            </Reveal>
          )}
          <Reveal>
            <Card className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">{editable ? t("آخر نسخة مُسلّمة", "Last submitted version") : t("محتوى التقرير", "Report content")}</h2>
                {submittedRevs.length > 1 && (
                  <div className="flex gap-1 rounded-full bg-line/60 p-1">
                    {submittedRevs.map((v, i) => (
                      <button key={v.id} onClick={() => setRevIdx(i)} className={cx("relative rounded-full px-3 py-1 text-xs font-semibold", i === revIdx ? "text-ink" : "text-muted")}>
                        {i === revIdx && <motion.span layoutId="rev" className="absolute inset-0 rounded-full bg-surface shadow-card" transition={spring} />}
                        <span className="relative">{t(`نسخة ${v.revision}`, `Rev ${v.revision}`)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {!rev ? <p className="text-muted">{t("لم يُسلّم القسم أي نسخة بعد.", "The department hasn't submitted a version yet.")}</p> : (
                <motion.dl key={rev.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  {(fields.length ? fields : Object.keys(rev.content ?? {}).map((k) => ({ key: k, label: k, required: false }))).map((f) => (
                    <div key={f.key}>
                      <dt className="text-sm font-semibold text-muted">{f.label}{f.required && <span className="text-crit"> *</span>}</dt>
                      <dd className="mt-1 whitespace-pre-wrap rounded-2xl bg-bg px-4 py-3 leading-relaxed">{rev.content?.[f.key]?.trim() || <span className="text-muted">{t("— لم يُعبّأ", "— not filled")}</span>}</dd>
                    </div>
                  ))}
                  <p className="text-xs text-muted">{t("أُرسلت", "Submitted")} {fmtDateTime(rev.submitted_at, lang)}</p>
                </motion.dl>
              )}
            </Card>
          </Reveal>
          {!!reviews.length && (
            <Reveal delay={0.05}>
              <Card className="p-6">
                <h2 className="mb-4 flex items-center gap-2 font-bold"><MessageSquare className="size-5 text-primary" />{t("قرارات المراجعة", "Review decisions")}</h2>
                <ul className="space-y-3">
                  {reviews.map((v) => (
                    <li key={v.id} className="rounded-2xl bg-bg p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={v.decision === "approved" ? "good" : "warn"}>{v.decision === "approved" ? t("اعتُمد", "Approved") : t("أُعيد", "Returned")}</Badge>
                        <span className="text-xs text-muted">{names[v.reviewer_id] ?? "—"} · {fmtDateTime(v.decided_at, lang)}</span>
                      </div>
                      {v.note && <p className="mt-2 text-sm">{v.note}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          )}
        </div>
        <Reveal delay={0.08}>
          <Card className="divide-y divide-line">
            <Fact icon={Building2} label={t("القسم", "Department")} value={deptName(r.department_id)} />
            <Fact icon={CalendarClock} label={t("الاستحقاق", "Due")} value={fmtDateTime(r.due_at, lang)} />
            <Fact icon={Send} label={t("أول تسليم", "First submitted")} value={fmtDateTime(r.first_submitted_at, lang)} />
            <a href={`hadctrl://report/${r.id}`} className="flex items-center gap-3 p-4 text-sm font-semibold text-primary hover:bg-bg"><Smartphone className="size-4" />{t("افتح في تطبيق iPhone", "Open in the iPhone app")}</a>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
