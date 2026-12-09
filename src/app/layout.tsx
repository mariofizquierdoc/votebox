import type { Metadata } from "next";
import { Cinzel, Geist_Mono, Great_Vibes, Montserrat } from "next/font/google";
import "./globals.css";
import { HTML_LANG, t } from "@/i18n";
import { DEFAULT_THEME } from "@/themes";

// Body text in every theme; MEDEC headings use its 800 italic, the Match Point Sunset survey title its 900 italic.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});
// Match Point Sunset: serif capitals for headings ("SUNSET") and a script for accents ("Celebration").
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "600", "700"] });
const greatVibes = Great_Vibes({ variable: "--font-great-vibes", subsets: ["latin"], weight: "400" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "votebox",
  description: t.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The app default theme (admin, login, home, 404). Survey pages override it in their ThemeFrame.
    <html
      lang={HTML_LANG}
      data-theme={DEFAULT_THEME}
      className={`${montserrat.variable} ${cinzel.variable} ${greatVibes.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
