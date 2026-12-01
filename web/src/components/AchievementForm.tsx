"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Loader2, Save, Send } from "lucide-react";
import * as api from "@/lib/api";
import { canSubmitAchievement, type Achievement } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Button, Card, cx } from "@/components/ui";

/** Draft / edit an achievement (spec §16). Members draft; only the head submits, and only with a stated impact. */
export default function AchievementForm({ existing, onSaved }: { existing?: Achievement; onSaved?: () => void }) {
  const { t } = usePrefs();
  const router = useRouter();
  const { user, period, departments } = useSession();
  const mine = departments.filter((d) => !d.archived_at && user.departments.some((x) => x.id === d.id));
  const [dept, setDept] = useState(existing?.department_id ?? (mine.length === 1 ? mine[0].id : ""));
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [impact, setImpact] = useState(existing?.impact_text ?? "");
  const [beneficiary, setBeneficiary] = useState(existing?.beneficiary ?? "");
  const [busy, setBusy] = useState<"save" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = useRef<string | null>(existing?.id ?? null);
  const version = useRef<number | null>(existing?.version ?? null);
  const saveId = useRef(api.newRequestId());
  const submitId = useRef(api.newRequestId());
  const periodId = existing?.period_id ?? period?.id ?? null;
  const asHead = dept ? canSubmitAchievement({ department_id: dept, status: "draft" } as Achievement, user) : false;

  async function save() {
    const r = await api.saveAchievement({ id: id.current, version: version.current, departmentId: dept, periodId: periodId!, title: title.trim(),
      description: description.trim(), impact: impact.trim(), beneficiary: beneficiary.trim() || null, requestId: saveId.current });
    id.current = r.achievement_id; version.current = r.version; saveId.current = api.newRequestId();
    return r;
  }

  async function run(kind: "save" | "submit") {
    setError(null);
    if (!dept) return setError(t("اختر القسم", "Choose a department"));
    if (!periodId) return setError(t("لا توجد فترة مفتوحة", "There is no open period"));
    if (title.trim().length < 3) return setError(t("العنوان قصير جدًا", "The title is too short"));
    if (kind === "submit" && impact.trim().length < 3) return setError(t("اذكر الأثر قبل الإرسال", "State the impact before submitting"));
    setBusy(kind);
    try {
      const r = await save();
      if (kind === "submit") await api.submitAchievement({ id: r.achievement_id, version: r.version, requestId: submitId.current });
      if (onSaved) { onSaved(); setBusy(null); } else router.replace(`/app/execution/achievements/${r.achievement_id}`);
    } catch (e) {
      setError(e instanceof api.ApiError ? t(...e.title) : t("تعذر الحفظ", "Couldn't save"));
      setBusy(null);
    }
  }

  const input = "w-full rounded-2xl bg-bg px-4 py-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary";
  if (!mine.length && !existing) return <Card className="p-8 text-center">{t("توثيق المنجزات متاح لأعضاء الأقسام.", "Documenting achievements is available to department members.")}</Card>;
  return (
    <Card className="space-y-5 p-6">
      {!existing && (
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("القسم", "Department")}</span>
          <select value={dept} onChange={(e) => setDept(e.target.value)} className={input}>
            <option value="" disabled>{t("اختر القسم", "Choose a department")}</option>
            {mine.map((d) => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
          </select></label>
      )}
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("العنوان", "Title")}</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={input} /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("الوصف", "Description")}</span><textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={input} /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("الأثر", "Impact")}</span><textarea rows={3} value={impact} onChange={(e) => setImpact(e.target.value)} className={input} /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("المستفيد (اختياري)", "Beneficiary (optional)")}</span><input value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} className={input} /></label>
      {error && <p role="alert" className="rounded-xl bg-crit/10 px-3 py-2 text-sm font-medium text-crit">{error}</p>}
      <div className={cx("flex flex-wrap justify-end gap-2")}>
        <Button variant="secondary" onClick={() => run("save")} disabled={!!busy}>{busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}{t("حفظ كمسودة", "Save draft")}</Button>
        {asHead && <Button onClick={() => run("submit")} disabled={!!busy}>{busy === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t("إرسال للاعتماد", "Submit for approval")}</Button>}
      </div>
      {!asHead && <p className="text-xs text-muted">{t("يرسل رئيس القسم المنجز للاعتماد.", "The department head submits the achievement for approval.")}</p>}
    </Card>
  );
}
