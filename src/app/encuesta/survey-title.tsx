/**
 * The survey title on the public pages. Styled per theme by .vb-title in themes.css. The last word is
 * wrapped so a theme can color it: on Match Point Sunset it's lime, like "MATCH POINT" on the poster.
 */
export function SurveyTitle({ title, className = "" }: { title: string; className?: string }) {
  const text = title.trim();
  const cut = text.lastIndexOf(" ");
  return (
    <h1 className={`vb-title ${className}`}>
      {cut < 0 ? (
        text
      ) : (
        <>
          {text.slice(0, cut + 1)}
          <span className="vb-title-accent">{text.slice(cut + 1)}</span>
        </>
      )}
    </h1>
  );
}
