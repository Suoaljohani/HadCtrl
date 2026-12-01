"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, ListChecks, Plus, Search, Trophy, User } from "lucide-react";
import * as api from "@/lib/api";
import {
  achievementStatusTitle, achievementTone, headsDept, isDirector, isOpen, isOverdue, priorityTitle, taskStatusTitle, taskStatusTone,
  type Task, type TaskStatus,
} from "@/lib/domain";
import { fmtDate, fmtNumber } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Badge, Button, CardLink, EmptyState, PageHeader, Segmented, SkeletonList, cx, spring } from "@/components/ui";

type Filter = "mine" | "open" | "overdue" | "approval" | "all";

export default function ExecutionPage() { return <Suspense><Execution /></Suspense>; }

function Execution() {
  const { t } = usePrefs();
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useSession();
  const tab = params.get("tab") === "achievements" ? "achievements" : "tasks";
  const canCreate = isDirector(user) || user.departments.some((d) => headsDept(user, d.id));
  return (
    <div>
      <PageHeader title={t("التنفيذ", "Execution")} subtitle={t("المهام والمنجزات", "Tasks and achievements")}
        actions={canCreate && tab === "tasks" ? <Link href="/app/execution/tasks/new"><Button><Plus className="size-4" />{t("مهمة جديدة", "New task")}</Button></Link>
          : tab === "achievements" && user.departments.length ? <Link href="/app/execution/achievements/new"><Button><Plus className="size-4" />{t("منجز جديد", "New achievement")}</Button></Link> : undefined} />
      <div className="mb-5">
        <Segmented id="exec" value={tab} onChange={(v) => router.replace(v === "tasks" ? "/app/execution" : "/app/execution?tab=achievements")}
          options={[{ value: "tasks", label: t("المهام", "Tasks") }, { value: "achievements", label: t("المنجزات", "Achievements") }]} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={spring}>
          {tab === "tasks" ? <Tasks /> : <Achievements />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Tasks() {
  const { t, lang } = usePrefs();
  const { user, deptName, names } = useSession();
  const data = useAsync(() => api.tasks(), []);
  const [filter, setFilter] = useState<Filter>(isDirector(user) ? "open" : "mine");
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const all = data.data ?? [];
    const now = Date.now();
    const f = (x: Task) => {
      switch (filter) {
        case "mine": return x.assignee_id === user.userId && isOpen(x);
        case "open": return isOpen(x);
        case "overdue": return isOverdue(x, now);
        case "approval": return x.status === "submitted";
        default: return true;
      }
    };
    const needle = q.trim();
    return all.filter(f).filter((x) => !needle || x.title.includes(needle) || deptName(x.department_id).includes(needle));
  }, [data.data, filter, q, user.userId, deptName]);

  const counts = useMemo(() => {
    const all = data.data ?? [];
    return {
      mine: all.filter((x) => x.assignee_id === user.userId && isOpen(x)).length,
      open: all.filter(isOpen).length,
      overdue: all.filter((x) => isOverdue(x)).length,
      approval: all.filter((x) => x.status === "submitted").length,
      all: all.length,
    } as Record<Filter, number>;
  }, [data.data, user.userId]);

  const filters: { v: Filter; ar: string; en: string }[] = [
    { v: "mine", ar: "مهامي", en: "Mine" }, { v: "open", ar: "المفتوحة", en: "Open" }, { v: "overdue", ar: "المتأخرة", en: "Overdue" },
    { v: "approval", ar: "بانتظار الاعتماد", en: "Awaiting approval" }, { v: "all", ar: "الكل", en: "All" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <button key={f.v} onClick={() => setFilter(f.v)}
            className={cx("relative rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition-colors", filter === f.v ? "text-white ring-primary" : "text-muted ring-line hover:text-ink")}>
            {filter === f.v && <motion.span layoutId="task-filter" className="absolute inset-0 rounded-full bg-primary" transition={spring} />}
            <span className="relative">{t(f.ar, f.en)} <span className="num opacity-75">{fmtNumber(counts[f.v], lang)}</span></span>
          </button>
        ))}
        <label className="ms-auto flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 ring-1 ring-line">
          <Search className="size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("تصفية…", "Filter…")} className="w-36 bg-transparent text-sm outline-none" />
        </label>
      </div>

      {data.status === "loading" && !data.data ? <SkeletonList /> : data.status === "error" ? (
        <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل المهام", "Couldn't load tasks")} action={<Button onClick={() => data.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} />
      ) : !list.length ? (
        <EmptyState icon={<ListChecks className="size-7" />} title={t("لا مهام هنا", "No tasks here")} message={t("جرّب تصفية أخرى.", "Try another filter.")} />
      ) : (
        <motion.ul layout className="grid grid-cols-1 gap-3">
          <AnimatePresence initial={false}>
            {list.map((x, i) => (
              <motion.li key={x.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.025 } }} exit={{ opacity: 0, scale: 0.98 }}>
                <TaskRow task={x} dept={deptName(x.department_id)} assignee={x.assignee_id ? names[x.assignee_id] : undefined} lang={lang} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

function TaskRow({ task, dept, assignee, lang }: { task: Task; dept: string; assignee?: string; lang: "ar" | "en" }) {
  const { t } = usePrefs();
  const overdue = isOverdue(task);
  return (
    <CardLink href={`/app/execution/tasks/${task.id}`} className="flex items-center gap-4 p-4">
      <span className={cx("h-12 w-1.5 shrink-0 rounded-full", task.priority === "urgent" ? "bg-crit" : task.priority === "high" ? "bg-warn" : "bg-primary/40")} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{task.title}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span>{dept}</span>
          {assignee && <span className="flex items-center gap-1"><User className="size-3" />{assignee}</span>}
          {task.due_at && <span className={cx("flex items-center gap-1", overdue && "font-semibold text-crit")}><CalendarClock className="size-3" />{fmtDate(task.due_at, lang)}</span>}
          {task.priority !== "normal" && <span>{t(...priorityTitle[task.priority])}</span>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <Badge tone={taskStatusTone(task.status as TaskStatus)}>{t(...taskStatusTitle[task.status])}</Badge>
        {overdue && <Badge tone="crit">{t("متأخرة", "Overdue")}</Badge>}
      </div>
    </CardLink>
  );
}

function Achievements() {
  const { t, lang } = usePrefs();
  const { period, deptName } = useSession();
  const data = useAsync(() => api.achievements(period?.id ?? null), [period?.id]);
  if (data.status === "loading" && !data.data) return <SkeletonList />;
  if (data.status === "error") return <EmptyState icon={<AlertTriangle className="size-7" />} title={t("تعذر تحميل المنجزات", "Couldn't load achievements")} action={<Button onClick={() => data.reload()}>{t("إعادة المحاولة", "Try again")}</Button>} />;
  const list = data.data ?? [];
  if (!list.length) return <EmptyState icon={<Trophy className="size-7" />} title={t("لا منجزات في هذه الفترة", "No achievements this period")} message={t("تُوثّق المنجزات من تطبيق iPhone وتظهر هنا.", "Achievements documented in the iPhone app appear here.")} />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((a, i) => (
        <motion.div key={a.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: Math.min(i, 10) * 0.04 }}>
          <CardLink href={`/app/execution/achievements/${a.id}`} className="flex h-full flex-col gap-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-warn/12 text-warn"><Trophy className="size-5" /></span>
              <Badge tone={achievementTone(a.status)}>{t(...achievementStatusTitle[a.status])}</Badge>
            </div>
            <div className="text-lg font-bold">{a.title}</div>
            {a.impact_text && <p className="line-clamp-2 text-sm text-muted">{a.impact_text}</p>}
            <div className="mt-auto text-xs text-muted">{deptName(a.department_id)} · {fmtDate(a.submitted_at ?? a.approved_at, lang)}</div>
          </CardLink>
        </motion.div>
      ))}
    </div>
  );
}
