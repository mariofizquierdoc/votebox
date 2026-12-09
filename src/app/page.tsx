import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-24">
      <h1 className="text-4xl font-black tracking-tight">votebox</h1>
      <p className="mt-2 text-zinc-600">Fun office polls. Got a survey link? Open it to vote.</p>
      <Link href="/admin" className="mt-6 font-medium text-indigo-600 underline">
        Admin →
      </Link>
    </main>
  );
}
