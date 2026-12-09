import Image from "next/image";
import { THEMES, type ThemeId } from "@/themes";

// Logo files in public/brand/. null = a styled "medec" text wordmark until the real file is added;
// then set the path here (e.g. "/brand/medec-logo.svg") and nothing else changes.
const LOGO_FILES: Record<"color" | "white", string | null> = {
  color: null,
  white: null,
};

/** The MEDEC logo, full color or white (for dark backgrounds). */
export function Logo({ variant, className = "" }: { variant: "color" | "white"; className?: string }) {
  const file = LOGO_FILES[variant];
  if (file) {
    return <Image src={file} alt="MEDEC" width={180} height={56} priority className={`h-12 w-auto ${className}`} />;
  }
  return (
    <span className={`vb-wordmark vb-wordmark-${variant} text-4xl ${className}`} aria-label="MEDEC">
      med<span>ec</span>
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
      <Logo variant={THEMES[theme].logo} className="mb-6" />
      <div
        className={`vb-arch w-full px-5 pb-8 pt-(--vb-arch-pad-top) sm:px-8 ${width === "wide" ? "max-w-3xl" : "max-w-xl"}`}
      >
        {children}
      </div>
    </div>
  );
}
