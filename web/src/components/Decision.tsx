"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Eraser, Loader2, PenLine, X } from "lucide-react";
import * as api from "@/lib/api";
import { usePrefs } from "@/lib/i18n";
import { Button, cx, spring } from "@/components/ui";

export type DecisionOption = {
  id: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
  needsNote?: boolean;
  /** When set, a handwritten signature is collected first (if the server supports signatures). */
  signature?: { entityType: string; entityId: string; purpose: "approve" | "activate" | "complete" };
  /** Extra inputs shown in the dialog (e.g. the new assignee). */
  extra?: React.ReactNode;
  run: (note: string | null, requestId: string) => Promise<unknown>;
};

/**
 * Buttons for state transitions. Each attempt keeps one request id until it succeeds,
 * so a retry after a dropped connection is idempotent on the server.
 */
export function DecisionBar({ options, onDone }: { options: DecisionOption[]; onDone: () => void }) {
  const [active, setActive] = useState<DecisionOption | null>(null);
  const { t } = usePrefs();
  if (!options.length) return null;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Button key={o.id} variant={o.variant ?? "secondary"} onClick={() => setActive(o)}>
            {o.signature && <PenLine className="size-4" />}{o.label}
          </Button>
        ))}
      </div>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {active && <DecisionDialog key={active.id} option={active} onClose={() => setActive(null)} onDone={() => { setActive(null); onDone(); }} t={t} />}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function DecisionDialog({ option, onClose, onDone, t }: { option: DecisionOption; onClose: () => void; onDone: () => void; t: (a: string, e: string) => string }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [needsSig, setNeedsSig] = useState<boolean | null>(option.signature ? null : false);
  const [signed, setSigned] = useState(false);
  const pad = useRef<PadHandle>(null);
  const requestId = useRef(api.newRequestId());

  useEffect(() => {
    if (option.signature) api.signaturesEnabled().then(setNeedsSig).catch(() => setNeedsSig(false));
  }, [option.signature]);

  async function confirm() {
    if (option.needsNote && note.trim().length < 3) { setError(t("اكتب السبب (٣ أحرف على الأقل)", "Add a reason (at least 3 characters)")); return; }
    if (needsSig && !signed) { setError(t("وقّع في المساحة أعلاه", "Sign in the box above")); return; }
    setBusy(true); setError(null);
    try {
      if (needsSig && option.signature) {
        const png = await pad.current!.toBlob();
        await api.sign(png, option.signature.entityType, option.signature.entityId, option.signature.purpose, requestId.current);
      }
      await option.run(note.trim() || null, requestId.current);
      setDone(true);
      window.dispatchEvent(new Event("hc:notifications"));
      setTimeout(onDone, 900);
    } catch (e) {
      setError(e instanceof api.ApiError ? t(...e.title) : t("تعذر تنفيذ الإجراء", "Couldn't complete the action"));
      setBusy(false);
    }
  }

  return (
    <motion.div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={busy ? undefined : onClose}>
      <motion.div role="dialog" aria-modal aria-label={option.label} onClick={(e) => e.stopPropagation()}
        initial={{ y: 60, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={spring}
        className="card w-full max-w-lg !rounded-b-none p-6 sm:!rounded-[28px]">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="ok" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring} className="flex flex-col items-center gap-3 py-8">
              <motion.div initial={{ rotate: -30 }} animate={{ rotate: 0 }} transition={spring}><CheckCircle2 className="size-16 text-good" /></motion.div>
              <div className="text-xl font-bold">{t("تم", "Done")}</div>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0 }}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-bold">{option.label}</h2>
                <button onClick={onClose} disabled={busy} className="grid size-8 place-items-center rounded-full hover:bg-line/60" aria-label={t("إغلاق", "Close")}><X className="size-4" /></button>
              </div>
              {needsSig === null && <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-primary" /></div>}
              {needsSig && (
                <div className="mb-4">
                  <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold">{t("التوقيع", "Signature")}</span>
                    <button onClick={() => { pad.current?.clear(); setSigned(false); }} className="flex items-center gap-1 text-muted hover:text-ink"><Eraser className="size-4" />{t("مسح", "Clear")}</button>
                  </div>
                  <SignaturePad ref={pad} onChange={setSigned} />
                  <p className="mt-2 text-xs text-muted">{t("وقّع بإصبعك أو بالقلم أو بالفأرة. يُحفظ التوقيع مع سجل الاعتماد.", "Sign with your finger, pen or mouse. The signature is kept with the approval record.")}</p>
                </div>
              )}
              {option.extra}
              {(option.needsNote || needsSig !== null) && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold">{option.needsNote ? t("السبب (مطلوب)", "Reason (required)") : t("ملاحظة (اختيارية)", "Note (optional)")}</span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full resize-none rounded-2xl bg-bg p-3 ring-1 ring-line outline-none focus:ring-2 focus:ring-primary" />
                </label>
              )}
              {error && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-3 rounded-xl bg-crit/10 px-3 py-2 text-sm font-medium text-crit">{error}</motion.p>}
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose} disabled={busy}>{t("تراجع", "Cancel")}</Button>
                <Button variant={option.variant === "danger" ? "danger" : "primary"} onClick={confirm} disabled={busy || needsSig === null}>
                  {busy && <Loader2 className="size-4 animate-spin" />}{t("تأكيد", "Confirm")}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

type PadHandle = { clear: () => void; toBlob: () => Promise<Blob> };

/** Pressure-aware handwriting canvas (pointer events: finger, pen, mouse). */
function SignaturePad({ ref, onChange }: { ref: React.Ref<PadHandle>; onChange: (hasInk: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const ink = useRef(false);

  useEffect(() => {
    const c = canvas.current!;
    const ratio = window.devicePixelRatio || 1;
    const rect = c.getBoundingClientRect();
    c.width = rect.width * ratio;
    c.height = rect.height * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#16343e";
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  useImperativeHandle(ref, () => ({
    clear: () => {
      const c = canvas.current!;
      c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
      ink.current = false;
    },
    toBlob: () => new Promise<Blob>((resolve, reject) => canvas.current!.toBlob((b) => (b ? resolve(b) : reject(new Error("empty"))), "image/png")),
  }), []);

  return (
    <canvas ref={canvas}
      className={cx("h-44 w-full touch-none rounded-2xl bg-white ring-1 ring-line", "cursor-crosshair")}
      aria-label="signature pad"
      onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drawing.current = true; last.current = pos(e); }}
      onPointerMove={(e) => {
        if (!drawing.current || !last.current) return;
        const ctx = canvas.current!.getContext("2d")!;
        const p = pos(e);
        ctx.lineWidth = e.pointerType === "pen" ? 1.2 + e.pressure * 3 : 2.6;
        ctx.beginPath(); ctx.moveTo(last.current.x, last.current.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        last.current = p;
        if (!ink.current) { ink.current = true; onChange(true); }
      }}
      onPointerUp={() => { drawing.current = false; last.current = null; }}
      onPointerCancel={() => { drawing.current = false; last.current = null; }}
    />
  );
}
