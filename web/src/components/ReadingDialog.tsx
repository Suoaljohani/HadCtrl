"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, PlusCircle, X } from "lucide-react";
import * as api from "@/lib/api";
import type { IndicatorRow, Period } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { Button, cx, spring } from "@/components/ui";

/** Indicator reading entry (spec §10): value, or numerator/denominator for ratios, or "not applicable" with a reason. */
export default function ReadingButton({ row, period, onDone }: { row: IndicatorRow; period: Period; onDone: () => void }) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><PlusCircle className="size-4" />{row.approved ? t("تصحيح القراءة", "Correct reading") : t("إدخال قراءة", "Enter reading")}</Button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>{open && <Dialog row={row} period={period} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone(); }} />}</AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function Dialog({ row, period, onClose, onDone }: { row: IndicatorRow; period: Period; onClose: () => void; onDone: () => void }) {
  const { t } = usePrefs();
  const ratio = row.version?.measurement_type === "ratio";
  const [value, setValue] = useState("");
  const [num, setNum] = useState("");
  const [den, setDen] = useState("");
  const [na, setNa] = useState(false);
  const [naReason, setNaReason] = useState("");
  const [source, setSource] = useState("");
  const [correction, setCorrection] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(api.newRequestId());
  const toNum = (s: string) => { const v = Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,٫]/g, ".")); return s.trim() === "" || Number.isNaN(v) ? null : v; };

  async function submit() {
    setError(null);
    if (na) { if (naReason.trim().length < 3) return setError(t("اذكر سبب عدم الانطباق", "Give the reason it does not apply")); }
    else if (ratio) {
      const n = toNum(num), d = toNum(den);
      if (n == null || d == null) return setError(t("أدخل البسط والمقام", "Enter numerator and denominator"));
      if (n < 0 || d < 0) return setError(t("لا تُقبل قيم سالبة", "Negative values are not accepted"));
    } else if (toNum(value) == null) return setError(t("أدخل القيمة", "Enter the value"));
    if (row.approved && correction.trim().length < 3) return setError(t("اذكر سبب التصحيح", "Give the correction reason"));
    setBusy(true);
    try {
      await api.submitMeasurement({
        definitionVersionId: row.version!.id, periodId: period.id, requestId: requestId.current,
        value: !na && !ratio ? toNum(value) : null, numerator: !na && ratio ? toNum(num) : null, denominator: !na && ratio ? toNum(den) : null,
        notApplicableReason: na ? naReason.trim() : null, sourceNote: source.trim() || null, correctionReason: row.approved ? correction.trim() : null,
      });
      setDone(true);
      setTimeout(onDone, 900);
    } catch (e) {
      setError(e instanceof api.ApiError ? t(...e.title) : t("تعذر الإرسال", "Couldn't submit"));
      setBusy(false);
    }
  }

  const input = "w-full rounded-2xl bg-bg px-4 py-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary";
  return (
    <motion.div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={busy ? undefined : onClose}>
      <motion.div role="dialog" aria-modal aria-label={row.title} onClick={(e) => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={spring}
        className="card w-full max-w-lg !rounded-b-none p-6 sm:!rounded-[28px]">
        {done ? (
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring} className="flex flex-col items-center gap-3 py-8">
            <CheckCircle2 className="size-16 text-good" /><div className="text-xl font-bold">{t("أُرسلت للاعتماد", "Sent for approval")}</div>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold">{row.title}</h2><p className="text-sm text-muted"><span dir="ltr">{row.code}</span>{row.version?.target != null ? ` · ${t("المستهدف", "Target")} ${row.version.target}` : ""}</p></div>
              <button onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-line/60" aria-label={t("إغلاق", "Close")}><X className="size-4" /></button>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={na} onChange={(e) => setNa(e.target.checked)} className="accent-[var(--primary)]" />{t("لا ينطبق في هذه الفترة", "Not applicable this period")}</label>
            {na ? (
              <input value={naReason} onChange={(e) => setNaReason(e.target.value)} placeholder={t("السبب", "Reason")} className={input} />
            ) : ratio ? (
              <div className="grid grid-cols-2 gap-3">
                <label><span className="mb-1 block text-sm font-semibold">{t("البسط", "Numerator")}</span><input inputMode="decimal" dir="ltr" value={num} onChange={(e) => setNum(e.target.value)} className={input} /></label>
                <label><span className="mb-1 block text-sm font-semibold">{t("المقام", "Denominator")}</span><input inputMode="decimal" dir="ltr" value={den} onChange={(e) => setDen(e.target.value)} className={input} /></label>
              </div>
            ) : (
              <label><span className="mb-1 block text-sm font-semibold">{t("القيمة", "Value")} {row.version?.unit ? `(${row.version.unit})` : ""}</span><input inputMode="decimal" dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} className={input} /></label>
            )}
            <label className="block"><span className="mb-1 block text-sm font-semibold">{t("مصدر البيانات (اختياري)", "Data source (optional)")}</span><input value={source} onChange={(e) => setSource(e.target.value)} className={input} /></label>
            {row.approved && <label className="block"><span className="mb-1 block text-sm font-semibold">{t("سبب التصحيح (مطلوب)", "Correction reason (required)")}</span><input value={correction} onChange={(e) => setCorrection(e.target.value)} className={input} /></label>}
            <p className="text-xs text-muted">{t("لا تُحسب القراءة في النتائج حتى يعتمدها المدير.", "The reading does not count until the director approves it.")}</p>
            {error && <p role="alert" className="rounded-xl bg-crit/10 px-3 py-2 text-sm font-medium text-crit">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose} disabled={busy}>{t("تراجع", "Cancel")}</Button>
              <Button onClick={submit} disabled={busy} className={cx(busy && "opacity-80")}>{busy && <Loader2 className="size-4 animate-spin" />}{t("إرسال للاعتماد", "Submit for approval")}</Button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
