import type { SurveyStatus } from "@/lib/data";
import { t } from "@/i18n";

const STYLES: Record<SurveyStatus, string> = {
  draft: "bg-zinc-100 text-zinc-700",
  open: "bg-emerald-100 text-emerald-800",
  closed: "bg-amber-100 text-amber-800",
  archived: "bg-zinc-200 text-zinc-500",
};

export function StatusBadge({ status }: { status: SurveyStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>{t.status[status]}</span>;
}
