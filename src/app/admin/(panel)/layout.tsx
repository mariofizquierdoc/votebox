import Link from "next/link";
import { routes } from "@/lib/routes";
import { t } from "@/i18n";
import { logout } from "../actions";
import { Logo } from "../../encuesta/theme-frame";

// Static shell only. Each page checks the session itself (requireAdmin) before reading data:
// layouts and pages render in parallel, so a layout check alone would not protect them.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-col">
      {/* MEDEC style: navy bar with a red bottom stripe; the white logo sits on the navy. */}
      <header className="border-b-4 border-[#E30B2F] bg-[#0B3D7A] text-white">
        <nav className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3 text-sm">
          <Link href={routes.admin.home} className="flex items-baseline gap-2">
            <Logo variant="white" className="text-2xl" />
            <span className="font-semibold text-white/80">votebox</span>
          </Link>
          <Link href={routes.admin.home} className="text-white/80 hover:text-white">
            {t.admin.nav.surveys}
          </Link>
          <Link href={routes.admin.voters} className="text-white/80 hover:text-white">
            {t.admin.nav.voters}
          </Link>
          <form action={logout} className="ml-auto">
            <button className="text-white/80 hover:text-white">{t.admin.nav.signOut}</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
