import Image from "next/image";
import { THEMES, type ThemeId } from "@/themes";
import isotype from "../../../public/isotipo.webp";

/**
 * The MEDEC logo: the shield isotype (public/isotipo.webp, navy/red) plus the "medec" wordmark in text.
 * "white" is for dark backgrounds: the same image turned white with a CSS filter (.vb-logo-white in
 * themes.css; works because the shield's inside is transparent). Size it with font-size (text-*):
 * the shield scales with the text.
 */
export function Logo({ variant, className = "text-4xl" }: { variant: "color" | "white"; className?: string }) {
  return (
    <span className={`vb-logo vb-logo-${variant} inline-flex items-center gap-[0.2em] ${className}`}>
      <Image src={isotype} alt="" priority className="h-[1.25em] w-auto" />
      <span className="vb-wordmark" aria-label="MEDEC">
        med<span>ec</span>
      </span>
    </span>
  );
}

/**
 * Applies a survey's theme to everything inside: background, colors, fonts (data-theme + .vb-page),
 * the logo, and the card frame (.vb-arch: white card on MEDEC, gold arch on Sunset).
 */
export function ThemeFrame({
  theme,
  width = "narrow",
  children,
}: {
  theme: ThemeId;
  width?: "narrow" | "wide";
  children: React.ReactNode;
}) {
  return (
    <div data-theme={theme} className="vb-page flex min-h-dvh flex-1 flex-col items-center px-4 py-8 sm:py-12">
      <Logo variant={THEMES[theme].logo} className="mb-6 text-4xl" />
      <div
        className={`vb-arch w-full px-5 pb-8 pt-(--vb-arch-pad-top) sm:px-8 ${width === "wide" ? "max-w-3xl" : "max-w-xl"}`}
      >
        {children}
      </div>
    </div>
  );
}
