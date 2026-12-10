"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { t } from "@/i18n";

const m = t.admin.survey;

// The site address is the one the admin has open: voters use the same site, so nothing to configure.
// The server has no window, so it renders the bare path and the client fills in the origin after hydration.
const noSubscribe = () => () => {};
const useOrigin = () =>
  useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => "",
  );

type CopyState = "idle" | "copied" | "manual";

/** Full link in a read-only field plus a "Copiar enlace" button. */
export function CopyLink({ label, path, note }: { label: string; path: string; note?: string }) {
  const url = useOrigin() + path;
  const [state, setState] = useState<CopyState>("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      // Missing outside secure contexts (plain http on a LAN IP): fall back to selecting the text.
      await navigator.clipboard.writeText(url);
      setState("copied");
      timer.current = setTimeout(() => setState("idle"), 2000);
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setState("manual");
    }
  }

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          ref={inputRef}
          id={id}
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg border border-vb-border bg-white px-3 py-1.5 font-mono text-sm text-vb-text focus:border-vb-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={copy}
          className="w-32 shrink-0 rounded-lg border border-vb-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-vb-option-hover"
        >
          {state === "copied" ? m.copied : m.copyLink}
        </button>
      </div>
      <p aria-live="polite" className="sr-only">
        {state === "copied" ? m.copied : ""}
      </p>
      {state === "manual" && <p className="mt-1 text-xs text-vb-muted">{m.copyFallback}</p>}
      {note && <p className="mt-1 text-xs text-vb-muted">{note}</p>}
    </div>
  );
}
