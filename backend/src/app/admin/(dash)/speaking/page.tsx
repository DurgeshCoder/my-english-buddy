import { speakingReport } from "@/lib/analytics";
import { Card, PageHeader, Table, pct, Badge } from "@/components/ui";
import { GroupedBars } from "@/components/charts";

export default async function SpeakingPage() {
  const rows = await speakingReport();
  return (
    <>
      <PageHeader title="Speaking" subtitle="Answer accuracy, English share and gate results for each speaking level." />
      <Card title="Average answer accuracy and English share by level">
        <GroupedBars data={rows.map((r) => ({ level: `L${r.level}`, accuracy: r.avgAcc === null ? null : Math.round(r.avgAcc), english: r.avgEn === null ? null : Math.round(r.avgEn) }))}
          xKey="level" unit="%" maxY={100} series={[{ key: "accuracy", name: "Answer accuracy" }, { key: "english", name: "English share" }]} />
      </Card>
      <Card title="Details" className="mt-6">
        <Table head={["Level", "Language", "Targets", "Learners", "Answers", "Avg accuracy", "Avg English", "Meets targets", "Passed"]}
          rows={rows.map((r) => [
            `L${r.level} · ${r.name}`,
            <Badge key="l" tone={r.languageMode === "bilingual" ? "indigo" : "slate"}>{r.languageMode === "bilingual" ? "EN + HI" : "English"}</Badge>,
            `≥${r.accuracyTarget}%${r.englishTarget ? ` · ≥${r.englishTarget}% EN` : ""}`,
            r.learners, r.attempts, pct(r.avgAcc), pct(r.avgEn),
            pct(r.attempts ? (r.good / r.attempts) * 100 : null, 0), r.passed,
          ])} />
      </Card>
    </>
  );
}
