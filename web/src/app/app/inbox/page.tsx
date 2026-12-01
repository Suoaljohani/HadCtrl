"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import * as api from "@/lib/api";
import { entityHref, eventTitle } from "@/lib/domain";
import { fmtRelative } from "@/lib/format";
import { usePrefs } from "@/lib/i18n";
import { useAsync } from "@/lib/useAsync";
import { Button, EmptyState, PageHeader, SkeletonList, cx, spring } from "@/components/ui";

export default function InboxPage() {
  const { t, lang } = usePrefs();
  const router = useRouter();
  const data = useAsync(() => api.notifications(), []);
  const [readNow, setReadNow] = useState<Set<string>>(new Set());
  const list = data.data ?? [];
  const unread = list.filter((n) => !n.read_at && !readNow.has(n.id)).length;

  const open = async (id: string, type: string, entity: string) => {
    setReadNow((s) => new Set(s).add(id));
    api.markRead(id).then(() => window.dispatchEvent(new Event("hc:notifications"))).catch(() => {});
    const href = entityHref(type, entity);
    if (href) router.push(href);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("التنبيهات", "Notifications")} subtitle={unread ? t(`${unread} غير مقروءة`, `${unread} unread`) : t("لا جديد", "All caught up")}
        actions={unread > 0 ? <Button variant="secondary" onClick={async () => { await api.markAllRead(); setReadNow(new Set(list.map((n) => n.id))); window.dispatchEvent(new Event("hc:notifications")); }}><CheckCheck className="size-4" />{t("تعليم الكل كمقروء", "Mark all as read")}</Button> : undefined} />
      {data.status === "loading" && !data.data ? <SkeletonList /> : !list.length ? (
        <EmptyState icon={<Bell className="size-7" />} title={t("لا تنبيهات", "No notifications")} message={t("ستصلك هنا الإسنادات والإعادات والاعتمادات.", "Assignments, returns and approvals arrive here.")} />
      ) : (
        <motion.ul layout className="card divide-y divide-line overflow-hidden">
          <AnimatePresence initial={false}>
            {list.map((n, i) => {
              const isUnread = !n.read_at && !readNow.has(n.id);
              const title = eventTitle[n.event_type] ?? [n.event_type, n.event_type];
              return (
                <motion.li key={n.id} layout initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 12) * 0.025 } }}>
                  <button onClick={() => open(n.id, n.entity_type, n.entity_id)} className={cx("flex w-full items-center gap-4 p-4 text-start transition-colors hover:bg-bg", isUnread && "bg-primary/[0.04]")}>
                    <span className={cx("grid size-10 shrink-0 place-items-center rounded-2xl", isUnread ? "bg-primary text-white" : "bg-line text-muted")}><Bell className="size-5" /></span>
                    <span className="flex-1"><span className={cx("block", isUnread ? "font-bold" : "font-medium text-ink/80")}>{t(...title)}</span><span className="text-xs text-muted">{fmtRelative(n.created_at, lang)}</span></span>
                    <AnimatePresence>{isUnread && <motion.span exit={{ scale: 0 }} transition={spring} className="size-2.5 rounded-full bg-primary" />}</AnimatePresence>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
