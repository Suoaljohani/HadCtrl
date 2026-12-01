"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Building2, FileText, ListChecks, Target, Users } from "lucide-react";
import * as api from "@/lib/api";
import { goalLifecycleTitle, goalTone, isOpen, isOverdue, reportStatusTitle, reportStatusTone, taskStatusTitle, taskStatusTone } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Avatar, Badge, Card, CountUp, DetailSkeleton, EmptyState, Reveal, SectionTitle, cx } from "@/components/ui";

export default function DepartmentPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = usePrefs();
  const { departments, period, names } = useSession();
  const dept = departments.find((d) => d.id === id);
  const data = useAsync(async () => {
    const [tasks, goals, members, reports] = await Promise.all([
      api.tasks(), api.goals(), api.memberships(), period ? api.reports(period.id) : Promise.resolve([]),
    ]);
    return {
      tasks: tasks.filter((x) => x.department_id === id),
      goals: goals.filter((x) => x.department_id === id),
      members: members.filter((m) => m.department_id === id),
      reports: reports.filter((r) => r.department_id === id),
    };
  }, [id, period?.id]);

  if (!dept) return <EmptyState icon={<Building2 className="size-7" />} title={t("القسم غير متاح لك", "This department isn't available to you")} />;
  if (!data.data) return <DetailSkeleton />;
  const { tasks, goals, members, reports } = data.data;
  const open = tasks.filter(isOpen);
  const overdue = tasks.filter((x) => isOverdue(x));
  const roleLabel = (r: string) => r === "department_head" ? t("رئيس القسم", "Head") : r === "department_coordinator" ? t("منسق", "Coordinator") : t("عضو", "Member");

  return (
    <div className="space-y-8">
      <Link href="/app/departments" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("الأقسام", "Departments")}</Link>
      <div className="relative overflow-hidden rounded-[30px] bg-[#0b1d22] p-8 text-white">
        <motion.img src="/img/chevron.jpg" alt="" initial={{ scale: 1.2, opacity: 0 }} animate={{ scale: 1, opacity: 0.45 }} transition={{ duration: 1.2 }} className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1d22] to-[#0b1d22]/30" />
        <div className="relative">
          <div className="text-sm text-white/70" dir="ltr">{dept.code}</div>
          <h1 className="text-3xl font-bold sm:text-4xl">{dept.name_ar}</h1>
          <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
            {[[t("مهام مفتوحة", "Open tasks"), open.length], [t("متأخرة", "Overdue"), overdue.length], [t("أعضاء", "Members"), members.length]].map(([l, v], i) => (
              <div key={i} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/20 backdrop-blur"><div className="text-2xl font-bold"><CountUp value={v as number} /></div><div className="text-xs text-white/70">{l}</div></div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <Reveal>
            <SectionTitle icon={ListChecks} title={t("المهام المفتوحة", "Open tasks")} count={open.length} />
            {!open.length ? <Card className="p-5 text-muted">{t("لا مهام مفتوحة", "No open tasks")}</Card> : (
              <Card className="divide-y divide-line">
                {open.slice(0, 12).map((x) => (
                  <Link key={x.id} href={`/app/execution/tasks/${x.id}`} className="flex items-center gap-3 p-4 hover:bg-bg">
                    <div className="min-w-0 flex-1"><div className="truncate font-semibold">{x.title}</div><div className={cx("text-xs", isOverdue(x) ? "text-crit" : "text-muted")}>{fmtDate(x.due_at, lang)}{x.assignee_id ? ` · ${names[x.assignee_id] ?? ""}` : ""}</div></div>
                    <Badge tone={taskStatusTone(x.status)}>{t(...taskStatusTitle[x.status])}</Badge>
                  </Link>
                ))}
              </Card>
            )}
          </Reveal>
          <Reveal>
            <SectionTitle icon={FileText} title={t("تقارير الفترة", "Reports this period")} count={reports.length} />
            {!reports.length ? <Card className="p-5 text-muted">{t("لا تقارير في هذه الفترة", "No reports this period")}</Card> : (
              <Card className="divide-y divide-line">
                {reports.map((r) => (
                  <Link key={r.id} href={`/app/reports/${r.id}`} className="flex items-center gap-3 p-4 hover:bg-bg">
                    <div className="flex-1"><div className="font-semibold">{r.templateName}</div><div className="text-xs text-muted">{fmtDate(r.due_at, lang)}</div></div>
                    <Badge tone={reportStatusTone(r.status)}>{t(...reportStatusTitle[r.status])}</Badge>
                  </Link>
                ))}
              </Card>
            )}
          </Reveal>
          <Reveal>
            <SectionTitle icon={Target} title={t("الأهداف", "Goals")} count={goals.length} />
            {!goals.length ? <Card className="p-5 text-muted">{t("لا أهداف", "No goals")}</Card> : (
              <div className="grid gap-3 sm:grid-cols-2">
                {goals.map((g) => (
                  <Link key={g.id} href={`/app/performance/goals/${g.id}`} className="card block p-4 hover:shadow-lg">
                    <Badge tone={goalTone(g.lifecycle)}>{t(...goalLifecycleTitle[g.lifecycle])}</Badge>
                    <div className="mt-2 font-semibold">{g.title}</div>
                  </Link>
                ))}
              </div>
            )}
          </Reveal>
        </div>
        <Reveal>
          <SectionTitle icon={Users} title={t("الفريق", "Team")} count={members.length} />
          <Card className="divide-y divide-line">
            {[...members].sort((a, b) => (a.role === "department_head" ? -1 : b.role === "department_head" ? 1 : 0)).map((m) => (
              <div key={m.user_id + m.role} className="flex items-center gap-3 p-3.5">
                <Avatar name={names[m.user_id] ?? "?"} size={34} />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{names[m.user_id] ?? "—"}</div><div className="text-xs text-muted">{roleLabel(m.role)}</div></div>
              </div>
            ))}
            {!members.length && <div className="p-4 text-sm text-muted">{t("لا أعضاء", "No members")}</div>}
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
