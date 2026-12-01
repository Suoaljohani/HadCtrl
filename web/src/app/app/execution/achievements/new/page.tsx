"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePrefs } from "@/lib/i18n";
import AchievementForm from "@/components/AchievementForm";
import { PageHeader } from "@/components/ui";

export default function NewAchievementPage() {
  const { t } = usePrefs();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/app/execution?tab=achievements" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><ArrowRight className="size-4 ltr:rotate-180" />{t("المنجزات", "Achievements")}</Link>
      <PageHeader title={t("منجز جديد", "New achievement")} subtitle={t("وثّق ما أنجزه القسم وأثره", "Document what the department achieved and its impact")} />
      <AchievementForm />
    </div>
  );
}
