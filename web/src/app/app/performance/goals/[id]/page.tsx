"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Building2, CalendarClock, CheckCircle2, Circle, Flag, Smartphone, Target, User } from "lucide-react";
import * as api from "@/lib/api";
import { canRequestGoalCompletion, goalLifecycleTitle, goalTone, isDirector, priorityTitle } from "@/lib/domain";
import { fmtDate, fmtNumber } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { DecisionBar, type DecisionOption } from "@/components/Decision";
import { Badge, Card, DetailSkeleton, EmptyState, Fact, Reveal } from "@/components/ui";

export default function GoalPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = usePrefs();
  const { user, deptName, names } = useSession();
  const data = useAsync(async () => {
    const d = await api.goalDetail(id);
    if (!d) return null;
    return { ...d, names: await api.displayNames([d.goal.owner_id ?? ""]) };
  }, [id]);
  if (data.status === "loading" && !data.data) return <DetailSkeleton />;
  if (!data.data) return <EmptyState icon={<Target className="size-7" />} title={t("الهدف غير متاح لك", "This goal isn't available to you")} />;
  const { goal: g, version, milestones } = data.data;
  const nm = { ...names, ...data.data.names };
  const director = isDirector(user);
  const lc = g.lifecycle;
  const dec = (decision: api.GoalDecision) => (note: string | null, rid: string) => api.decideGoal({ goalId: g.id, decision, version: g.version, note, requestId: rid });
  const options: DecisionOption[] = [];
  if (director && lc === "draft") {
    options.push({ id: "activate", label: t("تفعيل الهدف", "Activate goal"), variant: "primary", signature: { entityType: "goal", entityId: g.id, purpose: "activate" }, run: dec("activate") });
    options.push({ id: "return", label: t("إعادة للتعديل", "Return for changes"), needsNote: true, run: dec("return") });
  }
  if (director && lc === "completion_pending") {
    options.push({ id: "complete", label: t("اعتماد الإقفال", "Approve completion"), variant: "primary", signature: { entityType: "goal", entityId: g.id, purpose: "complete" }, run: dec("complete") });
    options.push({ id: "reject_completion", label: t("رفض الإقفال", "Reject completion"), needsNote: true, run: dec("reject_completion") });
  }
  if (director && ["draft", "active", "completion_pending"].includes(lc)) {
    options.push({ id: "cancel", label: t("إلغاء الهدف", "Cancel goal"), variant: "danger", needsNote: true, run: dec("cancel") });
  }
  if (canRequestGoalCompletion(g, user)) {
    options.push({ id: "request", label: t("طلب إقفال الهدف", "Request goal completion"), variant: "primary",
      run: (note, rid) => api.requestGoalCompletion({ goalId: g.id, version: g.version, note, requestId: rid }) });
  }
  const done = milestones.filter((m) => m.completed_at && m.approved_by).length;

  return (
    <div className="space-y-6">
      <Link href="/app/performance" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("الأداء", "Performance")}</Link>
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="chevron-bg absolute inset-0 opacity-30" />
        <div className="relative">
          <div className="flex gap-2"><Badge tone={goalTone(lc)}>{t(...goalLifecycleTitle[lc])}</Badge>{g.priority !== "normal" && <Badge tone="warn">{t(...priorityTitle[g.priority])}</Badge>}</div>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{g.title}</h1>
          {version && (version.baseline != null || version.target_value != null) && (
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <div><div className="text-xs text-muted">{t("خط الأساس", "Baseline")}</div><div className="num text-2xl font-bold">{fmtNumber(version.baseline, lang, 2)} <span className="text-sm text-muted">{version.unit}</span></div></div>
              <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8 }} className="h-0.5 w-16 origin-right bg-primary/40" />
              <div><div className="text-xs text-muted">{t("المستهدف", "Target")}</div><div className="num text-2xl font-bold text-primary">{fmtNumber(version.target_value, lang, 2)} <span className="text-sm text-muted">{version.unit}</span></div></div>
            </div>
          )}
          {!!options.length && <div className="mt-6"><DecisionBar options={options} onDone={() => data.reload()} /></div>}
          {g.cancel_reason && <p className="mt-4 rounded-xl bg-bg px-4 py-3 text-sm">{t("سبب الإلغاء: ", "Cancellation reason: ")}{g.cancel_reason}</p>}
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Reveal><Card className="p-6"><h2 className="mb-2 font-bold">{t("الوصف", "Description")}</h2><p className="whitespace-pre-wrap leading-relaxed">{g.description || "—"}</p></Card></Reveal>
          {!!milestones.length && (
            <Reveal delay={0.05}>
              <Card className="p-6">
                <h2 className="mb-4 flex items-center gap-2 font-bold"><Flag className="size-5 text-primary" />{t("المراحل", "Milestones")} <span className="num text-sm font-normal text-muted">{fmtNumber(done, lang)} / {fmtNumber(milestones.length, lang)}</span></h2>
                <ol className="space-y-3">
                  {milestones.map((m, i) => {
                    const approved = !!(m.completed_at && m.approved_by);
                    return (
                      <motion.li key={m.id} initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="flex items-start gap-3 rounded-2xl bg-bg p-4">
                        {approved ? <CheckCircle2 className="mt-0.5 size-5 text-good" /> : <Circle className="mt-0.5 size-5 text-muted" />}
                        <div className="flex-1"><div className="font-semibold">{m.title}</div>{m.completion_criterion && <div className="text-sm text-muted">{m.completion_criterion}</div>}</div>
                        {m.completed_at && !m.approved_by && <Badge tone="warn">{t("بانتظار الاعتماد", "Awaiting approval")}</Badge>}
                      </motion.li>
                    );
                  })}
                </ol>
              </Card>
            </Reveal>
          )}
        </div>
        <Reveal delay={0.08}>
          <Card className="divide-y divide-line">
            <Fact icon={Building2} label={t("القسم", "Department")} value={deptName(g.department_id)} />
            <Fact icon={User} label={t("المسؤول", "Owner")} value={nm[g.owner_id ?? ""] ?? "—"} />
            <Fact icon={CalendarClock} label={t("البداية", "Start")} value={fmtDate(g.start_at, lang)} />
            <Fact icon={CalendarClock} label={t("الاستحقاق", "Due")} value={fmtDate(g.due_at, lang)} />
            <a href={`hadctrl://goal/${g.id}`} className="flex items-center gap-3 p-4 text-sm font-semibold text-primary hover:bg-bg"><Smartphone className="size-4" />{t("افتح في تطبيق iPhone", "Open in the iPhone app")}</a>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
