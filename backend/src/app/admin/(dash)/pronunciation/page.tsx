import Link from "next/link";
import { topRedWords } from "@/lib/analytics";
import { getStreams } from "@/lib/domain/settings";
import { Card, PageHeader, Table } from "@/components/ui";

export default async function PronunciationPage({ searchParams }: { searchParams: Promise<{ stream?: string; level?: string }> }) {
  const sp = await searchParams;
  const STREAMS = await getStreams();
  const stream = STREAMS.find((s) => s.id === sp.stream)?.id;
  const level = sp.level ? Number(sp.level) : undefined;
  const words = await topRedWords({ streamId: stream, level, limit: 60 });
  const max = words[0]?.misses ?? 1;
  const href = (s?: string, l?: number) => `/admin/pronunciation?${new URLSearchParams({ ...(s ? { stream: s } : {}), ...(l ? { level: String(l) } : {}) })}`;
  return (
    <>
      <PageHeader title="Pronunciation insights" subtitle="Main words learners misread most often in completed reading attempts." />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <Link href={href(undefined, level)} className={`rounded-full px-3 py-1 text-sm transition-colors ${!stream ? "bg-foreground text-background" : "border bg-card"}`}>All streams</Link>
        {STREAMS.map((s) => <Link key={s.id} href={href(s.id, level)} className={`rounded-full px-3 py-1 text-sm transition-colors ${stream === s.id ? "bg-foreground text-background" : "border bg-card"}`}>{s.name}</Link>)}
      </div>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link href={href(stream)} className={`rounded-full px-3 py-1 text-sm transition-colors ${!level ? "bg-primary text-primary-foreground" : "border bg-card"}`}>All levels</Link>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((l) => <Link key={l} href={href(stream, l)} className={`rounded-full px-3 py-1 text-sm transition-colors ${level === l ? "bg-primary text-primary-foreground" : "border bg-card"}`}>L{l}</Link>)}
      </div>
      <Card title="Most-misread words">
        <Table head={["#", "Word", "Times misread", "Learners", ""]} empty="No completed attempts for this filter yet."
          rows={words.map((w, i) => [i + 1, <b key="w">{w.word}</b>, w.misses, w.learners,
            <div key="b" className="h-2 w-40 rounded-full bg-muted"><div className="h-2 rounded-full bg-rose-400" style={{ width: `${(w.misses / max) * 100}%` }} /></div>])} />
      </Card>
    </>
  );
}
