import Link from "next/link";
import { funnel } from "@/lib/analytics";
import { getLevels, getStreams } from "@/lib/domain/settings";
import { Card, PageHeader, Table, pct } from "@/components/ui";
import { GroupedBars } from "@/components/charts";

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ track?: string; stream?: string }> }) {
  const sp = await searchParams;
  const [STREAMS, LEVELS] = await Promise.all([getStreams(), getLevels()]);
  const track = sp.track === "speaking" ? "speaking" : "reading";
  const stream = STREAMS.find((s) => s.id === sp.stream)?.id;
  const data = await funnel(track, stream);
  const top = data[0]?.reached || 0;
  const link = (t: string, s?: string) => `/admin/funnel?track=${t}${s ? `&stream=${s}` : ""}`;
  return (
    <>
      <PageHeader title="Level funnel" subtitle="How many learners reach and pass each level, and where they drop off." />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {(["reading", "speaking"] as const).map((t) => (
          <Link key={t} href={link(t, stream)} className={`rounded-full px-3 py-1 capitalize ${track === t ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}>{t}</Link>
        ))}
        <span className="mx-2 text-muted-foreground/40">|</span>
        <Link href={link(track)} className={`rounded-full px-3 py-1 text-sm transition-colors ${!stream ? "bg-foreground text-background" : "bg-card border border-border"}`}>All streams</Link>
        {STREAMS.map((s) => (
          <Link key={s.id} href={link(track, s.id)} className={`rounded-full px-3 py-1 text-sm transition-colors ${stream === s.id ? "bg-foreground text-background" : "bg-card border border-border"}`}>{s.name}</Link>
        ))}
      </div>
      <Card title={`Learners reaching and passing each ${track} level`}>
        <GroupedBars data={data.map((d) => ({ level: `L${d.level}`, reached: d.reached, passed: d.passed }))} xKey="level"
          series={[{ key: "reached", name: "Reached" }, { key: "passed", name: "Passed" }]} />
      </Card>
      <Card title="Details" className="mt-6">
        <Table
          head={["Level", track === "reading" ? "Pass goal" : "", "Reached", "Passed", "Pass rate", "Kept from L1", "Avg best score", "Avg attempts"]}
          rows={data.map((d) => [
            `L${d.level}`,
            track === "reading" ? `${LEVELS[d.level - 1]?.readingThreshold ?? "—"}%` : "",
            d.reached, d.passed,
            pct(d.reached ? (d.passed / d.reached) * 100 : null, 0),
            pct(top ? (d.reached / top) * 100 : null, 0),
            pct(d.avgBest), d.avgAttempts ?? "—",
          ])}
        />
      </Card>
    </>
  );
}
