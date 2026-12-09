"use client";

import { useActionState } from "react";
import { importVotersAction, type ImportState } from "../../actions";

export function ImportForm() {
  const [result, formAction, pending] = useActionState<ImportState, FormData>(importVotersAction, null);
  return (
    <form action={formAction} className="space-y-2">
      <h2 className="font-semibold">Add voters</h2>
      <textarea
        name="voters"
        rows={10}
        required
        placeholder={"ana@company.com, Ana\nmark@company.com, Mark\nallan@company.com"}
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
      />
      <p className="text-xs text-zinc-500">One per line: email, optionally followed by a comma and a name. Pasting from a spreadsheet works.</p>
      <button disabled={pending} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        Import
      </button>
      {result && (
        <p className="text-sm">
          Added {result.added} new.
          {result.invalid.length > 0 && (
            <span className="text-red-600"> Skipped invalid: {result.invalid.join(", ")}</span>
          )}
        </p>
      )}
    </form>
  );
}
