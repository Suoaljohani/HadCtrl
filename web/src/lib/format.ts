import type { Lang } from "./prefs";

// Hospital time, regardless of the browser zone (spec §07, §15).
export const HOSPITAL_TZ = "Asia/Riyadh";

const loc = (lang: Lang) => (lang === "ar" ? "ar-SA-u-nu-arab-ca-gregory" : "en-GB");

export function fmtNumber(n: number | null | undefined, lang: Lang, digits = 0): string {
  if (n == null || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat(loc(lang), { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n);
}
export function fmtPercent(n: number | null | undefined, lang: Lang, digits = 0): string {
  if (n == null || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat(loc(lang), { style: "percent", maximumFractionDigits: digits }).format(n / 100);
}
export function fmtDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(iso + "T12:00:00Z") : new Date(iso);
  return new Intl.DateTimeFormat(loc(lang), { timeZone: HOSPITAL_TZ, day: "numeric", month: "short", year: "numeric" }).format(d);
}
export function fmtDateTime(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(loc(lang), { timeZone: HOSPITAL_TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}
export function fmtRelative(iso: string, lang: Lang, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang === "ar" ? "ar-SA-u-nu-arab" : "en", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}
export function periodTitle(p: { type: string; start: string; end: string }, lang: Lang): string {
  const start = new Date(p.start + "T12:00:00Z");
  if (p.type === "monthly") return new Intl.DateTimeFormat(loc(lang), { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
  if (p.type === "quarterly") {
    const q = Math.floor(start.getUTCMonth() / 3) + 1;
    return lang === "ar" ? `الربع ${fmtNumber(q, lang)} ${fmtNumber(start.getUTCFullYear(), lang).replace(/٬/g, "")}` : `Q${q} ${start.getUTCFullYear()}`;
  }
  if (p.type === "annual" || p.type === "yearly") return new Intl.DateTimeFormat(loc(lang), { year: "numeric", timeZone: "UTC" }).format(start);
  return `${fmtDate(p.start, lang)} – ${fmtDate(p.end, lang)}`;
}
