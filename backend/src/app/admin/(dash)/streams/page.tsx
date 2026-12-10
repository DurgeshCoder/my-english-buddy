import { streamsReport } from "@/lib/analytics";
import { Card, PageHeader, Table, pct, Badge } from "@/components/ui";
import { GroupedBars } from "@/components/charts";

export default async function StreamsPage() {
  const rows = await streamsReport();
  return (
    <>
      <PageHeader title="Streams" subtitle="Learners, reading results and content status by study stream." />
      <Card title="Average reading accuracy by stream">
        <GroupedBars data={rows.map((r) => ({ stream: r.name.split(" ")[0], accuracy: r.avgAcc === null ? null : Math.round(r.avgAcc) }))} xKey="stream" unit="%" maxY={100}
          series={[{ key: "accuracy", name: "Avg accuracy" }]} />
      </Card>
      <Card title="Details" className="mt-6">
        <Table head={["Stream", "Learners", "Reading attempts", "Avg accuracy", "Passes", "Passages"]}
          rows={rows.map((r) => [
            <span key="n" className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.name}</span>,
            r.learners, r.attempts, pct(r.avgAcc), r.passes,
            <span key="p" className="flex gap-1"><Badge tone="green">{r.published}/10 live</Badge>{r.drafts > 0 && <Badge tone="amber">{r.drafts} drafts</Badge>}</span>,
          ])} />
      </Card>
    </>
  );
}
