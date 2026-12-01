"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import * as api from "@/lib/api";
import { headsDept, isDirector, priorityTitle, type Priority } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Button, Card, PageHeader, cx } from "@/components/ui";

/** Same validation as NewTaskDraft.validate in the app; the server checks again. */
export default function NewTaskPage() {
  const { t } = usePrefs();
  const router = useRouter();
  const { user, departments } = useSession();
  const members = useAsync(() => api.memberships(), []);
  const allowed = departments.filter((d) => !d.archived_at && (isDirector(user) || headsDept(user, d.id)));
  const [dept, setDept] = useState(allowed.length === 1 ? allowed[0].id : "");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [assignee, setAssignee] = useState("");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const requestId = useRef(api.newRequestId());
  const names = useAsync(() => api.displayNames((members.data ?? []).map((m) => m.user_id)), [members.data]);
  const people = useMemo(() => (members.data ?? []).filter((m) => m.department_id === dept), [members.data, dept]);

  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!dept) errs.dept = t("اختر القسم", "Choose a department");
    if (title.trim().length < 3) errs.title = t("العنوان قصير جدًا", "The title is too short");
    if (!assignee) errs.assignee = t("حدد المسؤول", "Choose an assignee");
    if (!due) errs.due = t("حدد موعد الاستحقاق", "Set a due date");
    else if (due <= today) errs.due = t("الموعد يجب أن يكون في المستقبل", "The due date must be in the future");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setServerError(null);
    try {
      const r = await api.createTask({ departmentId: dept, title: title.trim(), description: details.trim(), assigneeId: assignee, dueDate: due, priority, requestId: requestId.current });
      router.replace(`/app/execution/tasks/${r.task_id}`);
    } catch (err) {
      setServerError(err instanceof api.ApiError ? t(...err.title) : t("تعذر إنشاء المهمة", "Couldn't create the task"));
      setBusy(false);
    }
  }

  const input = (bad?: string) => cx("w-full rounded-2xl bg-bg px-4 py-3 ring-1 outline-none focus:ring-2 focus:ring-primary", bad ? "ring-crit" : "ring-line");
  const Err = ({ k }: { k: string }) => <AnimatePresence>{errors[k] && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1 text-sm text-crit">{errors[k]}</motion.p>}</AnimatePresence>;

  if (!allowed.length) {
    return <Card className="p-8 text-center">{t("إنشاء المهام متاح للمدير ورؤساء الأقسام.", "Creating tasks is available to the director and department heads.")}</Card>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/app/execution" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("التنفيذ", "Execution")}</Link>
      <PageHeader title={t("مهمة جديدة", "New task")} />
      <Card className="p-6">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("القسم", "Department")}</span>
            <select value={dept} onChange={(e) => { setDept(e.target.value); setAssignee(""); }} className={input(errors.dept)}>
              <option value="" disabled>{t("اختر القسم", "Choose a department")}</option>
              {allowed.map((d) => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
            </select><Err k="dept" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("العنوان", "Title")}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={input(errors.title)} maxLength={200} /><Err k="title" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("التفاصيل", "Details")}</span>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className={input()} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("المسؤول", "Assignee")}</span>
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!dept} className={input(errors.assignee)}>
                <option value="" disabled>{dept ? t("اختر من أعضاء القسم", "Choose a member") : t("اختر القسم أولًا", "Choose a department first")}</option>
                {people.map((m) => <option key={m.user_id} value={m.user_id}>{names.data?.[m.user_id] ?? m.user_id.slice(0, 8)}</option>)}
              </select><Err k="assignee" /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("موعد الاستحقاق", "Due date")}</span>
              <input type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} className={input(errors.due)} /><Err k="due" /></label>
          </div>
          <div><span className="mb-1.5 block text-sm font-semibold">{t("الأولوية", "Priority")}</span>
            <div className="flex flex-wrap gap-2">
              {(["low", "normal", "high", "urgent"] as Priority[]).map((p) => (
                <button type="button" key={p} onClick={() => setPriority(p)} className={cx("rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-colors", priority === p ? "bg-primary text-white ring-primary" : "ring-line hover:bg-bg")}>{t(...priorityTitle[p])}</button>
              ))}
            </div></div>
          {serverError && <p role="alert" className="rounded-xl bg-crit/10 px-3 py-2 text-sm font-medium text-crit">{serverError}</p>}
          <div className="flex justify-end"><Button type="submit" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />}{t("إنشاء وإسناد", "Create and assign")}</Button></div>
        </form>
      </Card>
    </div>
  );
}
