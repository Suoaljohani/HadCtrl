"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, type HTMLMotionProps } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefs } from "@/lib/i18n";
import { fmtNumber } from "@/lib/format";
import type { Pair, Tone } from "@/lib/domain";

export const spring = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 } as const;
export const softSpring = { type: "spring", stiffness: 180, damping: 26 } as const;

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

/** Card with a lift on hover and a press response, like the app's .hcCard style. */
export function Card({ className, children, interactive, ...rest }: HTMLMotionProps<"div"> & { interactive?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cx("card", className)}
      whileHover={interactive && !reduce ? { y: -3, boxShadow: "0 2px 4px rgb(0 0 0 / .05), 0 18px 40px rgb(22 52 62 / .14)" } : undefined}
      whileTap={interactive && !reduce ? { scale: 0.985 } : undefined}
      transition={spring}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function CardLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className="block rounded-[22px]">
      <Card interactive className={cx("h-full", className)}>{children}</Card>
    </Link>
  );
}

/** Fades and lifts content into place when it scrolls into view. */
export function Reveal({ children, delay = 0, className, y = 18 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ ...softSpring, delay }}
    >
      {children}
    </motion.div>
  );
}

export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } } },
  item: { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: softSpring } },
};

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} variants={stagger.container} initial={reduce ? false : "hidden"} animate="show">
      {children}
    </motion.div>
  );
}
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={stagger.item}>{children}</motion.div>;
}

/** Number that counts up once it is visible. Missing values stay "—", never 0. */
export function CountUp({ value, digits = 0, suffix = "", className }: { value: number | null; digits?: number; suffix?: string; className?: string }) {
  const { lang } = usePrefs();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const [text, setText] = useState(value == null ? "—" : fmtNumber(reduce ? value : 0, lang, digits));
  useEffect(() => {
    if (value == null) { setText("—"); return; }
    if (!inView) return;
    if (reduce) { setText(fmtNumber(value, lang, digits)); return; }
    const c = animate(mv, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1] });
    const unsub = mv.on("change", (v) => setText(fmtNumber(v, lang, digits)));
    return () => { c.stop(); unsub(); };
  }, [value, inView, reduce, lang, digits, mv]);
  return <span ref={ref} className={cx("num", className)}>{text}{value != null ? suffix : ""}</span>;
}

const toneClass: Record<Tone, string> = {
  good: "text-good bg-good/12 ring-good/25",
  warn: "text-warn bg-warn/12 ring-warn/25",
  crit: "text-crit bg-crit/12 ring-crit/25",
  info: "text-primary bg-primary/10 ring-primary/25",
  neutral: "text-neutral bg-neutral/10 ring-neutral/20",
};
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", toneClass[tone], className)}>
      {children}
    </span>
  );
}
export function T({ p }: { p: Pair }) { const { t } = usePrefs(); return <>{t(p[0], p[1])}</>; }

/** Coverage / score ring drawn with a spring. */
export function Ring({ value, size = 132, stroke = 12, tone = "info", children }: { value: number | null; size?: number; stroke?: number; tone?: Tone; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, value ?? 0)) / 100;
  const color = { good: "var(--good)", warn: "var(--warn)", crit: "var(--crit)", info: "var(--primary)", neutral: "var(--neutral)" }[tone];
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - pct) }}
          viewport={{ once: true }}
          transition={reduce ? { duration: 0 } : { duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Progress({ value, tone = "info", className }: { value: number | null; tone?: Tone; className?: string }) {
  const color = { good: "bg-good", warn: "bg-warn", crit: "bg-crit", info: "bg-primary", neutral: "bg-neutral" }[tone];
  return (
    <div className={cx("h-2 overflow-hidden rounded-full bg-line", className)}>
      {value != null && (
        <motion.div
          className={cx("h-full rounded-full", color)}
          initial={{ width: 0 }}
          whileInView={{ width: `${Math.max(0, Math.min(100, value))}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        />
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) { return <div className={cx("shimmer rounded-xl", className)} />; }
export function SkeletonCards({ n = 4 }: { n?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card space-y-3 p-5"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-3 w-full" /></div>
      ))}
    </div>
  );
}
export function SkeletonList({ n = 6 }: { n?: number }) {
  return (
    <div className="card divide-y divide-line">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4"><Skeleton className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: ReactNode; title: string; message?: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={softSpring}
      className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {message && <p className="max-w-md text-sm text-muted">{message}</p>}
      {action}
    </motion.div>
  );
}

export function Button({ variant = "primary", className, children, ...rest }: HTMLMotionProps<"button"> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  const v = {
    primary: "bg-primary text-white shadow-[0_6px_20px_-6px_var(--primary)] hover:brightness-110",
    secondary: "bg-surface text-ink ring-1 ring-line hover:bg-bg",
    ghost: "text-primary hover:bg-primary/10",
    danger: "bg-crit/10 text-crit ring-1 ring-crit/30 hover:bg-crit/15",
  }[variant];
  return (
    <motion.button whileTap={{ scale: 0.96 }} transition={spring}
      className={cx("inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-[filter,background-color] disabled:pointer-events-none disabled:opacity-50", v, className)}
      {...rest}>
      {children}
    </motion.button>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={softSpring} className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</motion.h1>
        {subtitle && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="mt-1 text-muted">{subtitle}</motion.p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Segmented control with a sliding pill (shared layout animation). */
export function Segmented<T extends string>({ value, options, onChange, id }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div role="tablist" className="inline-flex rounded-full bg-line/60 p-1">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cx("relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", value === o.value ? "text-ink" : "text-muted hover:text-ink")}>
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-surface shadow-card" transition={spring} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Track of lifecycle steps (assigned → completed etc.). */
export function LifecycleTrack({ steps, current }: { steps: Pair[]; current: number | null }) {
  const { t, lang } = usePrefs();
  return (
    <ol className="flex items-center gap-1">
      {steps.map((s, i) => {
        const done = current != null && i <= current;
        return (
          <li key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-line">
              <motion.div className="absolute inset-0 rounded-full bg-primary"
                style={{ transformOrigin: lang === "ar" ? "right" : "left" }}
                initial={{ scaleX: 0 }} animate={{ scaleX: done ? 1 : 0 }} transition={{ delay: i * 0.12, duration: 0.5, ease: "easeOut" }} />
            </div>
            <span className={cx("text-[11px] font-medium", done ? "text-ink" : "text-muted")}>{t(s[0], s[1])}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-[color-mix(in_srgb,var(--primary)_55%,var(--ink))] font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials || "؟"}
    </span>
  );
}

export function SectionTitle({ icon: Icon, title, count, action }: { icon: React.ComponentType<{ className?: string }>; title: string; count?: number; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Icon className="size-5 text-primary" />
      <h2 className="text-xl font-bold">{title}</h2>
      {count != null && <span className="num rounded-full bg-line px-2 text-sm font-semibold text-muted">{count}</span>}
      {action && <div className="ms-auto">{action}</div>}
    </div>
  );
}


export function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <Icon className="size-4 shrink-0 text-muted" />
      <span className="text-sm text-muted">{label}</span>
      <span className="ms-auto text-end text-sm font-semibold">{value}</span>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-8"><Skeleton className="h-5 w-24" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-2 w-full" /><Skeleton className="h-10 w-48" /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]"><div className="card h-48 p-6"><Skeleton className="h-full w-full" /></div><div className="card h-48 p-6"><Skeleton className="h-full w-full" /></div></div>
    </div>
  );
}
