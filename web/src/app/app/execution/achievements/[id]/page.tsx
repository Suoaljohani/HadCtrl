"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Building2, CalendarCheck, Send, Trophy, User, Users } from "lucide-react";
import * as api from "@/lib/api";
import { achievementStatusTitle, achievementTone, canDecideAchievement, canEditAchievement } from "@/lib/domain";
import AchievementForm from "@/components/AchievementForm";
import { fmtDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { DecisionBar } from "@/components/Decision";
import { Badge, Card, DetailSkeleton, EmptyState, Fact, Reveal } from "@/components/ui";

export default function AchievementPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = usePrefs();
  const { user, deptName, names } = useSession();
  const data = useAsync(async () => {
    const a = await api.achievement(id);
    if (!a) return null;
    return { a, names: await api.displayNames([a.created_by]) };
  }, [id]);
  if (data.status === "loading" && !data.data) return <DetailSkeleton />;
  if (!data.data) return <EmptyState icon={<Trophy className="size-7" />} title={t("المنجز غير متاح لك", "This achievement isn't available to you")} />;
  const { a } = data.data;
  const nm = { ...names, ...data.data.names };
  const decide = canDecideAchievement(a, user);
  return (
    <div className="space-y-6">
      <Link href="/app/execution?tab=achievements" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("المنجزات", "Achievements")}</Link>
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -end-16 -top-16 size-64 rounded-full bg-warn/10 blur-3xl" />
        <div className="relative">
          <Badge tone={achievementTone(a.status)}>{t(...achievementStatusTitle[a.status])}</Badge>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{a.title}</h1>
          {decide && (
            <div className="mt-6">
              <DecisionBar onDone={() => data.reload()} options={[
                { id: "approved", label: t("اعتماد", "Approve"), variant: "primary", signature: { entityType: "achievement", entityId: a.id, purpose: "approve" }, run: (note, rid) => api.decideAchievement({ id: a.id, decision: "approved", version: a.version, note, requestId: rid }) },
                { id: "returned", label: t("إعادة للاستكمال", "Return"), needsNote: true, run: (note, rid) => api.decideAchievement({ id: a.id, decision: "returned", version: a.version, note, requestId: rid }) },
                { id: "rejected", label: t("رفض", "Reject"), variant: "danger", needsNote: true, run: (note, rid) => api.decideAchievement({ id: a.id, decision: "rejected", version: a.version, note, requestId: rid }) },
              ]} />
            </div>
          )}
        </div>
      </Card>
      {canEditAchievement(a, user) && <Reveal><AchievementForm key={a.version} existing={a} onSaved={() => data.reload()} /></Reveal>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Reveal><Card className="p-6"><h2 className="mb-2 font-bold">{t("الوصف", "Description")}</h2><p className="whitespace-pre-wrap leading-relaxed">{a.description || "—"}</p></Card></Reveal>
          <Reveal delay={0.05}><Card className="p-6"><h2 className="mb-2 font-bold">{t("الأثر", "Impact")}</h2><p className="whitespace-pre-wrap leading-relaxed">{a.impact_text || "—"}</p></Card></Reveal>
        </div>
        <Reveal delay={0.08}>
          <Card className="divide-y divide-line">
            <Fact icon={Building2} label={t("القسم", "Department")} value={deptName(a.department_id)} />
            {a.beneficiary && <Fact icon={Users} label={t("المستفيد", "Beneficiary")} value={a.beneficiary} />}
            <Fact icon={User} label={t("وثّقه", "Documented by")} value={nm[a.created_by] ?? "—"} />
            <Fact icon={Send} label={t("أُرسل", "Submitted")} value={fmtDateTime(a.submitted_at, lang)} />
            <Fact icon={CalendarCheck} label={t("اعتُمد", "Approved")} value={fmtDateTime(a.approved_at, lang)} />
            {a.linked_task_id && <Link href={`/app/execution/tasks/${a.linked_task_id}`} className="block p-4 text-sm font-semibold text-primary hover:bg-bg">{t("المهمة المرتبطة", "Linked task")}</Link>}
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
