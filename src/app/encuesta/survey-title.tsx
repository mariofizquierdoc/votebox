/** The survey title on the public pages. Styled per theme by .vb-title in themes.css. */
export function SurveyTitle({ title, className = "" }: { title: string; className?: string }) {
  return <h1 className={`vb-title ${className}`}>{title}</h1>;
}
