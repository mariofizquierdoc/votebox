import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listVoters } from "@/lib/data";
import { removeVoterAction } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { ImportForm } from "./import-form";

export default function VotersPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Voter list</h1>
      <p className="mt-1 text-sm text-zinc-500">Only these emails can vote, in every survey.</p>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Loading…</p>}>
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
        <h2 className="font-semibold">{voters.length} voters</h2>
        <ul className="mt-2 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white text-sm">
          {voters.map((v) => (
            <li key={v.id} className="flex items-center gap-2 px-3 py-2">
              <span className="flex-1 truncate">{v.name ? `${v.name} · ${v.email}` : v.email}</span>
              <form action={removeVoterAction.bind(null, v.id)}>
                <ConfirmButton message={`Remove ${v.email} from the voter list?`} className="text-red-600 hover:underline">
                  Remove
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
