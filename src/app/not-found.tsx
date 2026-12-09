import Link from "next/link";
import { routes } from "@/lib/routes";
import { t } from "@/i18n";

// Spanish 404 for notFound() calls and unknown URLs (replaces Next's English default).
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-24">
      <p className="text-5xl font-black text-vb-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold">{t.notFound.title}</h1>
      <p className="mt-2 text-vb-muted">{t.notFound.body}</p>
      <Link href={routes.home} className="mt-6 font-medium text-vb-primary underline">
        {t.notFound.home}
      </Link>
    </main>
  );
}
