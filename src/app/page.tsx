import Link from "next/link";
import { routes } from "@/lib/routes";
import { t } from "@/i18n";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-24">
      <h1 className="text-4xl font-black tracking-tight">votebox</h1>
      <p className="mt-2 text-vb-muted">{t.home.tagline}</p>
      <Link href={routes.admin.home} className="mt-6 font-medium text-vb-primary underline">
        {t.home.admin}
      </Link>
    </main>
  );
}
