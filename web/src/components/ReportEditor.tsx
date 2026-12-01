"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Save, Send } from "lucide-react";
import * as api from "@/lib/api";
import type { Report } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { Button, Card, cx } from "@/components/ui";

/**
 * Report drafting for department members (spec §13). Saving keeps a draft
 * revision; only the head submits, and submitting first saves the current text so
 * the submitted revision is exactly what is on screen. Receipt is not approval.
 */
export default function ReportEditor({ report, fields, draft, previous, canSubmit, onChanged }: {
  report: Report; fields: api.ReportField[]; draft: api.ReportRevision | null; previous: api.ReportRevision | null;
  canSubmit: boolean; onChanged: () => void;
}) {
  const { t } = usePrefs();
  const initial = draft?.content ?? previous?.content ?? {};
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, initial[f.key] ?? ""])));
  const [busy, setBusy] = useState<"save" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const revisionVersion = useRef<number | null>(draft?.version ?? null);
  const reportVersion = useRef(report.version);
  const saveId = useRef(api.newRequestId());
  const submitId = useRef(api.newRequestId());

  async function save() {
    const r = await api.saveReportDraft({ reportId: report.id, content: values, revisionVersion: revisionVersion.current, requestId: saveId.current });
    revisionVersion.current = r.revision_version;
    reportVersion.current = r.report.version;
    saveId.current = api.newRequestId();
    return r;
  }

  async function onSave() {
    setBusy("save"); setError(null);
    try { await save(); setSaved(true); setTimeout(() => setSaved(false), 1800); }
    catch (e) { setError(e instanceof api.ApiError ? t(...e.title) : t("تعذر الحفظ", "Couldn't save")); }
    finally { setBusy(null); }
  }

  async function onSubmit() {
    const empty = fields.filter((f) => f.required && !values[f.key]?.trim()).map((f) => f.key);
    setMissing(empty);
    if (empty.length) { setError(t("أكمل الحقول المطلوبة", "Complete the required fields")); return; }
    setBusy("submit"); setError(null);
    try {
      const r = await save();
      await api.submitReport({ reportId: report.id, draftRevisionId: r.revision_id, version: reportVersion.current, requestId: submitId.current });
      window.dispatchEvent(new Event("hc:notifications"));
      onChanged();
    } catch (e) {
      setError(e instanceof api.ApiError ? t(...e.title) : t("تعذر الإرسال", "Couldn't submit"));
      setBusy(null);
    }
  }

  return (
    <Card className="p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{report.status === "returned" ? t("استكمال التقرير المعاد", "Complete the returned report") : t("إعداد التقرير", "Prepare the report")}</h2>
        <AnimatePresence>{saved && <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1 text-sm font-semibold text-good"><CheckCircle2 className="size-4" />{t("حُفظت المسودة", "Draft saved")}</motion.span>}</AnimatePresence>
      </div>
      <div className="space-y-4">
        {fields.map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1.5 block text-sm font-semibold">{f.label}{f.required && <span className="text-crit"> *</span>}</span>
            <textarea rows={4} value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
              className={cx("w-full rounded-2xl bg-bg p-3 leading-relaxed ring-1 outline-none focus:ring-2 focus:ring-primary", missing.includes(f.key) ? "ring-crit" : "ring-line")} />
          </label>
        ))}
        {!fields.length && <p className="text-sm text-muted">{t("لا حقول في قالب هذا التقرير.", "This report template has no fields.")}</p>}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-crit/10 px-3 py-2 text-sm font-medium text-crit">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onSave} disabled={!!busy}>{busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}{t("حفظ كمسودة", "Save draft")}</Button>
        {canSubmit && <Button onClick={onSubmit} disabled={!!busy}>{busy === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t("إرسال للمراجعة", "Submit for review")}</Button>}
      </div>
      {!canSubmit && <p className="mt-3 text-xs text-muted">{t("يرسل رئيس القسم التقرير بعد اكتماله.", "The department head submits the report once it is complete.")}</p>}
    </Card>
  );
}
