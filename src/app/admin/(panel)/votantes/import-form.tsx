"use client";

import { useActionState } from "react";
import { t } from "@/i18n";
import { fieldValidity } from "@/i18n/validation";
import { importVotersAction, type ImportState } from "../../actions";

const m = t.admin.voters;
const votersValidity = fieldValidity({ valueMissing: t.validation.votersMissing });

export function ImportForm() {
  const [result, formAction, pending] = useActionState<ImportState, FormData>(importVotersAction, null);
  return (
    <form action={formAction} className="space-y-2">
      <h2 className="font-semibold">{m.add}</h2>
      <textarea
        name="voters"
        rows={10}
        required
        {...votersValidity}
        placeholder={m.placeholder}
        className="w-full rounded-lg border border-vb-border px-3 py-2 font-mono text-sm"
      />
      <p className="text-xs text-vb-muted">{m.hint}</p>
      <button disabled={pending} className="rounded-lg bg-vb-primary px-4 py-2 text-sm font-semibold text-vb-on-primary hover:bg-vb-primary-hover disabled:opacity-60">
        {m.import}
      </button>
      {result && (
        <p className="text-sm">
          {m.added(result.added)}
          {result.invalid.length > 0 && (
            <span className="text-red-600"> {m.skipped(result.invalid.join(", "))}</span>
          )}
        </p>
      )}
    </form>
  );
}
