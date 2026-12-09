import type { SurveyStatus } from "@/lib/data";
import { t } from "@/i18n";
import { THEMES, type ThemeId } from "@/themes";

const STYLES: Record<SurveyStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  open: "bg-[#E3ECF7] text-[#0B3D7A]",
  closed: "bg-[#FDE7EA] text-[#A50A24]",
  archived: "bg-slate-200 text-slate-500",
};

export function StatusBadge({ status }: { status: SurveyStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>{t.status[status]}</span>;
}

/** The survey's theme: its first color as a dot plus the name. */
export function ThemeBadge({ theme }: { theme: ThemeId }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-vb-muted" title={t.admin.survey.theme}>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: THEMES[theme].swatches[0] }} aria-hidden="true" />
      {THEMES[theme].label}
    </span>
  );
}
