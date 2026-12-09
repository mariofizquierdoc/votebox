import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listVoters } from "@/lib/data";
import { removeVoterAction } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { ImportForm } from "./import-form";
import { t } from "@/i18n";

const m = t.admin.voters;

export default function VotersPage() {
  return (
    <>
      <h1 className="text-2xl font-bold text-vb-heading">{m.title}</h1>
      <p className="mt-1 text-sm text-vb-muted">{m.subtitle}</p>
      <Suspense fallback={<p className="mt-6 text-vb-muted">{t.common.loading}</p>}>
        <Voters />
      </Suspense>
    </>
  );
}

async function Voters() {
  await requireAdmin();
  const voters = await listVoters();
  return (
    <div className="mt-6 grid gap-8 sm:grid-cols-2">
      <ImportForm />
      <div>
        <h2 className="font-semibold">{m.count(voters.length)}</h2>
        <ul className="mt-2 divide-y divide-vb-border rounded-xl border border-vb-border bg-white text-sm">
          {voters.map((v) => (
            <li key={v.id} className="flex items-center gap-2 px-3 py-2">
              <span className="flex-1 truncate">{v.name ? `${v.name} · ${v.email}` : v.email}</span>
              <form action={removeVoterAction.bind(null, v.id)}>
                <ConfirmButton message={m.confirmRemove(v.email)} className="text-red-600 hover:underline">
                  {m.remove}
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
