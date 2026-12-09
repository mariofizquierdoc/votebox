import "server-only";
import { listVoters } from "@/lib/data";

/** Option labels from the voter list: the name if set, otherwise the email's local part ("ana.lopez" → "Ana Lopez"). */
export async function peopleNames(): Promise<string[]> {
  const voters = await listVoters();
  const names = voters.map(
    (v) =>
      v.name ??
      v.email
        .split("@")[0]
        .split(/[._-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
  );
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}
