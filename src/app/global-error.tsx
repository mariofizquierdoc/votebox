"use client";

import { HTML_LANG, t } from "@/i18n";

// Replaces the root layout when it fails, so it brings its own <html>. Global styles aren't
// loaded here, hence the inline styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang={HTML_LANG}>
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 560, margin: "96px auto", padding: "0 16px" }}>
        <title>{t.errorPage.title}</title>
        <h1>{t.errorPage.title}</h1>
        <p>{t.errorPage.body}</p>
        <button onClick={() => retry()}>{t.errorPage.retry}</button>
      </body>
    </html>
  );
}
