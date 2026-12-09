// Survey themes. Each survey stores one of these ids (surveys.theme). The look of a theme lives in
// src/app/themes.css under [data-theme="<id>"]. To add a theme: add an entry here and a CSS block there.

export type ThemeInfo = {
  label: string;
  /** Which MEDEC logo the voting/results pages show: full color (light backgrounds) or white (dark ones). */
  logo: "color" | "white";
  /** Colors shown in the admin's theme picker. */
  swatches: string[];
};

export const THEMES = {
  medec: {
    label: "MEDEC",
    logo: "color",
    swatches: ["#0B3D7A", "#E30B2F", "#FFFFFF"],
  },
  "sunset-match-point": {
    label: "Sunset Match Point",
    logo: "white",
    swatches: ["#7A4E6A", "#D8B25C", "#0E4A2B", "#C6E03A"],
  },
} satisfies Record<string, ThemeInfo>;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const DEFAULT_THEME: ThemeId = "medec";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && Object.hasOwn(THEMES, value);
}

export function themeOrDefault(value: unknown): ThemeId {
  return isThemeId(value) ? value : DEFAULT_THEME;
}
