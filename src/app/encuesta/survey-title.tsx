/**
 * The survey title on the public pages, styled per theme by .vb-title in themes.css. The last word is split
 * off so a theme can set it apart: on Match Point Sunset the rest is a top line in white serif capitals and
 * the last word sits below in gold script, like "SUNSET / Celebration" on the poster. MEDEC shows it as one
 * plain heading.
 */
export function SurveyTitle({ title, className = "" }: { title: string; className?: string }) {
  const text = title.trim();
  const cut = text.lastIndexOf(" ");
  return (
    <h1 className={`vb-title ${className}`}>
      {cut >= 0 && <span className="vb-title-top">{text.slice(0, cut + 1)}</span>}
      <span className="vb-title-accent">{cut >= 0 ? text.slice(cut + 1) : text}</span>
    </h1>
  );
}
