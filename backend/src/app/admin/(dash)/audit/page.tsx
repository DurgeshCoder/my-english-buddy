import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { Card, PageHeader, Table, fmtDateTime } from "@/components/ui";

export default async function AuditPage() {
  await requireAdmin("admin");
  const rows = await db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Audit log" subtitle="The last 200 changes made in the dashboard." />
      <Card>
        <Table head={["When", "Who", "Action", "Target", "Details"]}
          rows={rows.map((r) => [fmtDateTime(r.createdAt), r.actorEmail, <code key="a" className="text-xs">{r.action}</code>, r.target ?? "—",
            <code key="d" className="text-xs text-muted-foreground">{JSON.stringify(r.details)}</code>])} />
      </Card>
    </>
  );
}
