"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef } from "react";
import { ArrowRight, Building2, CalendarClock, Clock, Flag, History, Send, Smartphone, User, UserCog } from "lucide-react";
import * as api from "@/lib/api";
import {
  availableTransitions, isOverdue, priorityTitle, taskLifecycleStep, taskLifecycleTitles, taskStatusTitle, taskStatusTone,
  transitionNeedsNote, transitionTitle, type TaskStatus, type TaskTransition,
} from "@/lib/domain";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { DecisionBar, type DecisionOption } from "@/components/Decision";
import { Avatar, Badge, Card, DetailSkeleton, EmptyState, Fact, LifecycleTrack, Reveal, cx } from "@/components/ui";

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = usePrefs();
  const { user, deptName, names } = useSession();
  const data = useAsync(async () => {
    const task = await api.task(id);
    if (!task) return null;
    const [events, members] = await Promise.all([api.taskEvents(id), api.memberships().catch(() => [])]);
    const more = await api.displayNames([...events.map((e) => e.actor_id ?? ""), task.creator_id, task.assignee_id ?? "", ...members.map((m) => m.user_id)]);
    return { task, events, members: members.filter((m) => m.department_id === task.department_id), names: more };
  }, [id]);
  const newAssignee = useRef<string>("");

  if (data.status === "loading" && !data.data) return <DetailSkeleton />;
  if (!data.data) return <EmptyState icon={<Flag className="size-7" />} title={t("المهمة غير متاحة لك", "This task isn't available to you")} message={t("قد تكون حُذفت أو لا تملك صلاحية عرضها.", "It may have been removed, or you don't have access.")} />;

  const { task, events, members } = data.data;
  const nm = { ...names, ...data.data.names };
  const transitions = availableTransitions(task, user);
  const overdue = isOverdue(task);

  const options: DecisionOption[] = transitions.map((tr: TaskTransition) => ({
    id: tr,
    label: t(...transitionTitle[tr]),
    variant: tr === "approve" || tr === "submit" || tr === "start" || tr === "acknowledge" ? "primary" : tr === "cancel" ? "danger" : "secondary",
    needsNote: transitionNeedsNote(tr),
    signature: tr === "approve" ? { entityType: "task", entityId: task.id, purpose: "approve" } : undefined,
    extra: tr === "reassign" ? (
      <label className="mb-3 block">
        <span className="mb-1.5 block text-sm font-semibold">{t("المسؤول الجديد", "New assignee")}</span>
        <select defaultValue="" onChange={(e) => { newAssignee.current = e.target.value; }} className="w-full rounded-2xl bg-bg p-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary">
          <option value="" disabled>{t("اختر من أعضاء القسم", "Choose a department member")}</option>
          {members.filter((m) => m.user_id !== task.assignee_id).map((m) => <option key={m.user_id} value={m.user_id}>{nm[m.user_id] ?? m.user_id.slice(0, 8)}</option>)}
        </select>
      </label>
    ) : undefined,
    run: (note, requestId) => api.transitionTask({ taskId: task.id, version: task.version, transition: tr, note, requestId, newAssigneeId: tr === "reassign" ? newAssignee.current || null : null }),
  }));

  return (
    <div className="space-y-6">
      <Link href="/app/execution" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("التنفيذ", "Execution")}</Link>

      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="chevron-bg absolute inset-0 opacity-30" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={taskStatusTone(task.status as TaskStatus)}>{t(...taskStatusTitle[task.status])}</Badge>
            {overdue && <Badge tone="crit">{t("متأخرة", "Overdue")}</Badge>}
            {task.priority !== "normal" && <Badge tone={task.priority === "urgent" ? "crit" : "warn"}>{t(...priorityTitle[task.priority])}</Badge>}
          </div>
          <motion.h1 layoutId={`task-${task.id}`} className="mt-3 text-2xl font-bold sm:text-3xl">{task.title}</motion.h1>
          <div className="mt-6"><LifecycleTrack steps={taskLifecycleTitles} current={taskLifecycleStep(task.status)} /></div>
          <div className="mt-6"><DecisionBar options={options} onDone={() => data.reload()} /></div>
          {!transitions.length && task.status !== "completed" && task.status !== "cancelled" && (
            <p className="mt-4 text-sm text-muted">{t("لا إجراء مطلوب منك على هذه المهمة الآن.", "No action is needed from you on this task right now.")}</p>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Reveal>
            <Card className="p-6">
              <h2 className="mb-3 font-bold">{t("التفاصيل", "Details")}</h2>
              <p className="whitespace-pre-wrap leading-relaxed text-ink/85">{task.description || <span className="text-muted">{t("لا وصف", "No description")}</span>}</p>
            </Card>
          </Reveal>
          <Reveal delay={0.05}>
            <Card className="p-6">
              <h2 className="mb-4 flex items-center gap-2 font-bold"><History className="size-5 text-primary" />{t("السجل", "History")}</h2>
              {!events.length ? <p className="text-sm text-muted">{t("لا أحداث مسجلة", "No recorded events")}</p> : (
                <ol className="relative space-y-5 border-s-2 border-line ps-5">
                  {events.map((e, i) => (
                    <motion.li key={e.id} initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }} className="relative">
                      <span className="absolute -start-[27px] top-1 size-3 rounded-full bg-primary ring-4 ring-surface" />
                      <div className="text-sm font-semibold">
                        {e.to_status && (e.to_status in taskStatusTitle) ? t(...taskStatusTitle[e.to_status as TaskStatus]) : e.event}
                        <span className="font-normal text-muted"> · {nm[e.actor_id ?? ""] ?? "—"}</span>
                      </div>
                      <div className="text-xs text-muted">{fmtDateTime(e.created_at, lang)}</div>
                      {e.note && <p className="mt-1 rounded-xl bg-bg px-3 py-2 text-sm">{e.note}</p>}
                    </motion.li>
                  ))}
                </ol>
              )}
            </Card>
          </Reveal>
        </div>
        <Reveal delay={0.08}>
          <Card className="divide-y divide-line">
            <Fact icon={Building2} label={t("القسم", "Department")} value={<Link className="text-primary hover:underline" href={`/app/departments/${task.department_id}`}>{deptName(task.department_id)}</Link>} />
            <Fact icon={User} label={t("المسؤول", "Assignee")} value={task.assignee_id ? <span className="flex items-center gap-2"><Avatar name={nm[task.assignee_id] ?? "?"} size={24} />{nm[task.assignee_id] ?? "—"}</span> : "—"} />
            <Fact icon={UserCog} label={t("أنشأها", "Created by")} value={nm[task.creator_id] ?? "—"} />
            <Fact icon={CalendarClock} label={t("الاستحقاق", "Due")} value={<span className={cx(overdue && "font-semibold text-crit")}>{fmtDateTime(task.due_at, lang)}</span>} />
            {task.original_due_at && task.original_due_at !== task.due_at && <Fact icon={Clock} label={t("الموعد الأصلي", "Original due")} value={fmtDate(task.original_due_at, lang)} />}
            <Fact icon={Send} label={t("أول رفع", "First submitted")} value={fmtDateTime(task.first_submitted_at, lang)} />
            <a href={`hadctrl://task/${task.id}`} className="flex items-center gap-3 p-4 text-sm font-semibold text-primary hover:bg-bg">
              <Smartphone className="size-4" />{t("افتح في تطبيق iPhone", "Open in the iPhone app")}
            </a>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
