"use client";

import { useEffect } from "react";
import { t } from "@/i18n";

// Spanish error boundary for unexpected runtime errors in any page.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-24">
      <h1 className="text-2xl font-bold">{t.errorPage.title}</h1>
      <p className="mt-2 text-vb-muted">{t.errorPage.body}</p>
      <button
        onClick={() => retry()}
        className="mt-6 self-start rounded-lg bg-vb-primary px-4 py-2 text-sm font-semibold text-vb-on-primary hover:bg-vb-primary-hover"
      >
        {t.errorPage.retry}
      </button>
    </main>
  );
}
