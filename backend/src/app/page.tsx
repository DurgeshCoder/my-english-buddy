import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl text-white">📘</div>
      <h1 className="text-2xl font-semibold">My English Buddy API</h1>
      <p className="text-slate-600">This server powers the mobile app and the admin dashboard.</p>
      <Link href="/admin" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">Open admin dashboard</Link>
    </main>
  );
}
