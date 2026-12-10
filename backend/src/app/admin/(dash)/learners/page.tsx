import Link from "next/link";
import { learnersList } from "@/lib/analytics";
import { getStreams } from "@/lib/domain/settings";
import { Card, PageHeader, Table, fmtDate, fmtDateTime, input, btn } from "@/components/ui";

export default async function LearnersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const page = Math.max(1, Number(sp.page ?? 1));
  const [{ total, rows }, STREAMS] = await Promise.all([learnersList(q, page), getStreams()]);
  const pages = Math.max(1, Math.ceil(total / 50));
  const streamName = (id: string | null) => STREAMS.find((s) => s.id === id)?.name ?? "—";
  return (
    <>
      <PageHeader title="Learners" subtitle={`${total.toLocaleString("en-IN")} learners${q ? ` matching "${q}"` : ""}`} />
      <form className="mb-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Search by name or email" className={input} />
        <button className={btn}>Search</button>
      </form>
      <Card>
        <Table head={["Learner", "Stream", "Reading passed", "Speaking passed", "XP", "Streak", "Last active", "Joined"]}
          rows={rows.map((r) => [
            <Link key="l" href={`/admin/learners/${r.id}`} className="font-medium text-primary hover:underline">{r.name || r.email}<div className="text-xs font-normal text-muted-foreground">{r.email}</div></Link>,
            streamName(r.streamId), r.readingPassed ? `L${r.readingPassed}` : "—", r.speakingPassed ? `L${r.speakingPassed}` : "—",
            r.xp, r.streak ? `🔥 ${r.streak}` : "—", fmtDateTime(r.lastActive), fmtDate(r.createdAt),
          ])} />
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            {page > 1 && <Link href={`?q=${encodeURIComponent(q)}&page=${page - 1}`} className="text-primary">← Previous</Link>}
            <span className="text-muted-foreground">Page {page} of {pages}</span>
            {page < pages && <Link href={`?q=${encodeURIComponent(q)}&page=${page + 1}`} className="text-primary">Next →</Link>}
          </div>
        )}
      </Card>
    </>
  );
}
