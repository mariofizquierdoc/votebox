import { es } from "./es";

/** Shape every language file must match. */
export type Messages = typeof es;

/** Active messages. Spanish is the only language for now. */
export const t: Messages = es;

/** Neutral Latin American Spanish: "45%" (no space), "1.234". */
export const LOCALE = "es-419";
export const HTML_LANG = "es";

const percent = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat(LOCALE);

/** ratio 0..1 → "45%" */
export function formatPercent(ratio: number): string {
  return percent.format(ratio);
}

export function formatNumber(n: number): string {
  return number.format(n);
}
