"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Building2, Search, Users } from "lucide-react";
import * as api from "@/lib/api";
import { usePrefs } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAsync } from "@/lib/useAsync";
import { Avatar, Badge, CardLink, CountUp, EmptyState, PageHeader, SkeletonCards, spring } from "@/components/ui";

const CATEGORY: Record<string, [string, string]> = {
  medical: ["طبي", "Medical"], nursing: ["تمريض", "Nursing"], support: ["مساند", "Support"], administrative: ["إداري", "Administrative"],
  quality: ["جودة", "Quality"], technical: ["فني", "Technical"],
};

export default function DepartmentsPage() {
  const { t } = usePrefs();
  const { departments, period, names } = useSession();
  const pulse = useAsync(async () => {
    const [snap, members] = await Promise.all([period ? api.dashboard(period.id).catch(() => null) : null, api.memberships()]);
    return { snap, members };
  }, [period?.id]);
  const [q, setQ] = useState("");
  const list = useMemo(() => departments.filter((d) => !d.archived_at && (!q.trim() || d.name_ar.includes(q.trim()) || d.code.toLowerCase().includes(q.trim().toLowerCase()))), [departments, q]);

  return (
    <div>
      <PageHeader title={t("الأقسام", "Departments")} subtitle={t(`${list.length} قسمًا`, `${list.length} departments`)}
        actions={<label className="flex items-center gap-2 rounded-full bg-surface px-3 py-2 ring-1 ring-line"><Search className="size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ابحث عن قسم", "Find a department")} className="w-40 bg-transparent text-sm outline-none" /></label>} />
      {!pulse.data && pulse.status === "loading" ? <SkeletonCards n={6} /> : !list.length ? <EmptyState icon={<Building2 className="size-7" />} title={t("لا أقسام", "No departments")} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d, i) => {
            const p = pulse.data?.snap?.departments.find((x) => x.department_id === d.id);
            const team = (pulse.data?.members ?? []).filter((m) => m.department_id === d.id);
            const head = team.find((m) => m.role === "department_head");
            return (
              <motion.div key={d.id} initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: Math.min(i, 11) * 0.035 }}>
                <CardLink href={`/app/departments/${d.id}`} className="relative flex h-full flex-col overflow-hidden p-5">
                  <div className="absolute -end-8 -top-8 size-28 rounded-full bg-primary/8" />
                  <div className="relative flex items-start justify-between gap-2">
                    <div><div className="text-lg font-bold">{d.name_ar}</div><div className="text-xs text-muted" dir="ltr">{d.code}</div></div>
                    {CATEGORY[d.category] && <Badge>{t(...CATEGORY[d.category])}</Badge>}
                  </div>
                  {head && <div className="relative mt-4 flex items-center gap-2 text-sm"><Avatar name={names[head.user_id] ?? "?"} size={28} /><span className="font-semibold">{names[head.user_id] ?? "—"}</span><span className="text-muted">· {t("رئيس القسم", "Head")}</span></div>}
                  <div className="relative mt-auto flex items-center gap-4 pt-5 text-sm">
                    <span className="flex items-center gap-1 text-muted"><Users className="size-4" /><CountUp value={team.length} /></span>
                    {p && <>
                      <span className="text-muted">{t("مفتوحة", "Open")} <b className="text-ink"><CountUp value={p.open_tasks} /></b></span>
                      <span className="text-muted">{t("متأخرة", "Overdue")} <b className={p.overdue_tasks ? "text-crit" : "text-ink"}><CountUp value={p.overdue_tasks} /></b></span>
                    </>}
                  </div>
                </CardLink>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
