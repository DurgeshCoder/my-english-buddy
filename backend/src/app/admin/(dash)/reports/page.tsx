import { Card, PageHeader } from "@/components/ui";

const REPORTS = [
  { kind: "learners", title: "Learners", text: "One row per learner: stream, levels passed, mean accuracy, XP, streak, last active." },
  { kind: "reading-attempts", title: "Reading attempts", text: "Every completed reading attempt with accuracy and misread words." },
  { kind: "speaking-attempts", title: "Speaking answers", text: "Every spoken answer with transcript, accuracy and English share." },
  { kind: "level-progress", title: "Level progress", text: "Best score and status for each learner, track and level." },
];

export default function ReportsPage() {
  return (
    <>
      <PageHeader title="Reports" subtitle="Download CSV files that open in Excel or Google Sheets." />
      <div className="grid gap-4 md:grid-cols-2">
        {REPORTS.map((r) => (
          <Card key={r.kind} title={r.title}>
            <p className="mb-4 text-sm text-muted-foreground">{r.text}</p>
            <a href={`/api/admin/reports/${r.kind}`} className="inline-flex rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Download CSV</a>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">College or batch reports need a college field on learner profiles; that is planned for v1.2 in the PRD.</p>
    </>
  );
}
