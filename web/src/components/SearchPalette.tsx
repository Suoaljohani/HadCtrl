"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Building2, CornerDownLeft, FileText, Gauge, ListChecks, Loader2, Search, Target, Trophy, X } from "lucide-react";
import * as api from "@/lib/api";
import { achievementStatusTitle, goalLifecycleTitle, reportStatusTitle, taskStatusTitle, type Pair } from "@/lib/domain";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Badge, cx, spring } from "@/components/ui";

const GROUPS = [
  { key: "departments", icon: Building2, ar: "الأقسام", en: "Departments", href: (h: api.SearchHit) => `/app/departments/${h.id}` },
  { key: "goals", icon: Target, ar: "الأهداف", en: "Goals", href: (h: api.SearchHit) => `/app/performance/goals/${h.id}` },
  { key: "indicators", icon: Gauge, ar: "المؤشرات", en: "Indicators", href: () => `/app/performance?tab=indicators` },
  { key: "tasks", icon: ListChecks, ar: "المهام", en: "Tasks", href: (h: api.SearchHit) => `/app/execution/tasks/${h.id}` },
  { key: "reports", icon: FileText, ar: "التقارير", en: "Reports", href: (h: api.SearchHit) => `/app/reports/${h.id}` },
  { key: "achievements", icon: Trophy, ar: "المنجزات", en: "Achievements", href: (h: api.SearchHit) => `/app/execution/achievements/${h.id}` },
] as const;

function statusLabel(group: string, s: string | null): Pair | null {
  if (!s) return null;
  const maps: Record<string, Record<string, Pair>> = { tasks: taskStatusTitle, reports: reportStatusTitle, achievements: achievementStatusTitle, goals: goalLifecycleTitle };
  if (group === "departments") return s === "archived" ? ["مؤرشف", "Archived"] : null;
  return maps[group]?.[s] ?? null;
}

/** ⌘K search (spec §17): debounced, latest query wins, results grouped by kind. */
export default function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = usePrefs();
  const router = useRouter();
  const { period } = useSession();
  const [q, setQ] = useState("");
  const [periodOnly, setPeriodOnly] = useState(false);
  const [results, setResults] = useState<api.SearchResults | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Pair | null>(null);
  const [cursor, setCursor] = useState(0);
  const seq = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { requestAnimationFrame(() => input.current?.focus()); } else { setQ(""); setResults(null); } }, [open]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) { setResults(null); setBusy(false); return; }
    const id = ++seq.current;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const r = await api.search(query, periodOnly ? period?.id ?? null : null);
        if (id === seq.current) { setResults(r); setError(null); setCursor(0); }
      } catch (e) {
        if (id === seq.current) setError(e instanceof api.ApiError ? e.title : ["تعذر البحث", "Search failed"]);
      } finally { if (id === seq.current) setBusy(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [q, periodOnly, period?.id]);

  const flat = results ? GROUPS.flatMap((g) => (results[g.key] ?? []).map((h) => ({ g, h }))) : [];
  const go = (i: number) => { const item = flat[i]; if (!item) return; onClose(); router.push(item.g.href(item.h)); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 px-4 pt-[10vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal aria-label={t("البحث", "Search")} onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: -20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }} transition={spring}
            className="card w-full max-w-2xl overflow-hidden !rounded-[26px]">
            <div className="flex items-center gap-3 border-b border-line px-5">
              {busy ? <Loader2 className="size-5 animate-spin text-primary" /> : <Search className="size-5 text-muted" />}
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ابحث في الأقسام والأهداف والمهام والتقارير…", "Search departments, goals, tasks, reports…")}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onClose();
                  if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(flat.length - 1, c + 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
                  if (e.key === "Enter") go(cursor);
                }}
                className="h-16 flex-1 bg-transparent text-lg outline-none focus-visible:outline-none" />
              <button onClick={onClose} className="grid size-8 place-items-center rounded-full text-muted hover:bg-line/60" aria-label={t("إغلاق", "Close")}><X className="size-4" /></button>
            </div>
            <label className="flex items-center gap-2 border-b border-line px-5 py-2.5 text-sm text-muted">
              <input type="checkbox" checked={periodOnly} onChange={(e) => setPeriodOnly(e.target.checked)} className="accent-[var(--primary)]" />
              {t("التقارير والمنجزات في الفترة الحالية فقط", "Reports and achievements in the current period only")}
            </label>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {q.trim().length > 0 && q.trim().length < 2 && <p className="p-4 text-sm text-muted">{t("اكتب حرفين على الأقل", "Type at least two characters")}</p>}
              {!q.trim() && <p className="p-4 text-sm text-muted">{t("يبدأ البحث بعد حرفين؛ تُطابق الألف والياء والتاء المربوطة بأشكالها.", "Search starts after two characters; Arabic letter variants match.")}</p>}
              {error && <p className="p-4 text-sm text-crit">{t(...error)}</p>}
              {results && !flat.length && !busy && <p className="p-6 text-center text-muted">{t("لا نتائج مطابقة", "No matching results")}</p>}
              {results && GROUPS.map((g) => {
                const hits = results[g.key] ?? [];
                if (!hits.length) return null;
                const Icon = g.icon;
                return (
                  <div key={g.key} className="mb-2">
                    <div className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-muted"><Icon className="size-3.5" />{t(g.ar, g.en)}</div>
                    {hits.map((h) => {
                      const i = flat.findIndex((f) => f.h === h);
                      const s = statusLabel(g.key, h.status);
                      return (
                        <motion.button key={h.id} layout onMouseEnter={() => setCursor(i)} onClick={() => go(i)}
                          className={cx("relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start", i === cursor && "bg-primary/10")}>
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span>
                          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{h.title}</span>{h.subtitle && <span className="block truncate text-xs text-muted">{h.subtitle}</span>}</span>
                          {s && <Badge>{t(...s)}</Badge>}
                          {i === cursor && <CornerDownLeft className="size-4 text-muted" />}
                        </motion.button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
