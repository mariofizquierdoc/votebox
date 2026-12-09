import Link from "next/link";
import { logout } from "../actions";

// Static shell only. Each page checks the session itself (requireAdmin) before reading data:
// layouts and pages render in parallel, so a layout check alone would not protect them.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <nav className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3 text-sm">
          <Link href="/admin" className="font-bold">
            votebox
          </Link>
          <Link href="/admin" className="text-zinc-600 hover:text-zinc-900">
            Surveys
          </Link>
          <Link href="/admin/voters" className="text-zinc-600 hover:text-zinc-900">
            Voter list
          </Link>
          <form action={logout} className="ml-auto">
            <button className="text-zinc-500 hover:text-zinc-900">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
