import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin, canEdit } from "@/lib/admin";
import { getLevels, getStreams } from "@/lib/domain/settings";
import { Badge, ButtonLink, Card, PageHeader, Table, fmtDate } from "@/components/ui";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ stream?: string }> }) {
  const me = await requireAdmin("viewer");
  const sp = await searchParams;
  const [STREAMS, LEVELS] = await Promise.all([getStreams(), getLevels()]);
  const stream = STREAMS.find((s) => s.id === sp.stream)?.id ?? STREAMS[0]?.id ?? "";
  const [passages, tasks] = await Promise.all([
    db.select().from(schema.passages).orderBy(asc(schema.passages.level)),
    db.select().from(schema.speakingTasks).orderBy(asc(schema.speakingTasks.level)),
  ]);
  const mine = passages.filter((p) => p.streamId === stream);
  return (
    <>
      <PageHeader title="Content" subtitle="Reading passages per stream and level, and the 10 speaking tasks."
        actions={canEdit(me.role) ? <ButtonLink href={`/admin/content/passages/new?stream=${stream}`}>New passage</ButtonLink> : undefined} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {STREAMS.map((s) => {
          const live = passages.filter((p) => p.streamId === s.id && p.status === "published").length;
          return (
            <Link key={s.id} href={`/admin/content?stream=${s.id}`} className={`rounded-full px-3 py-1 text-sm transition-colors ${stream === s.id ? "bg-foreground text-background" : "border bg-card"}`}>
              {s.name} <span className="opacity-70">{live}/10</span>
            </Link>
          );
        })}
      </div>
      <Card title={`Reading passages · ${STREAMS.find((s) => s.id === stream)?.name}`}>
        <Table head={["Level", "Title", "Words", "Main words", "Audio", "Status", "Updated", ""]}
          rows={LEVELS.flatMap((l) => {
            const ps = mine.filter((p) => p.level === l.level);
            if (!ps.length) return [[`L${l.level}`, <span key="m" className="text-muted-foreground">Missing — target {l.targetParagraphs} paragraphs, ~{l.targetWords} words</span>, "", "", "", <Badge key="b" tone="red">None</Badge>, "",
              canEdit(me.role) ? <Link key="c" href={`/admin/content/passages/new?stream=${stream}&level=${l.level}`} className="text-primary hover:underline">Create</Link> : ""]];
            return ps.map((p) => [`L${p.level}`, p.title, p.wordCount, p.mainWordCount, p.audio ? "✓" : "—",
              <Badge key="s" tone={p.status === "published" ? "green" : "amber"}>{p.status}</Badge>, fmtDate(p.updatedAt),
              <Link key="e" href={`/admin/content/passages/${p.id}`} className="text-primary hover:underline">{canEdit(me.role) ? "Edit" : "View"}</Link>]);
          })} />
      </Card>
      <Card title="Speaking tasks (same for every stream)" className="mt-6">
        <Table head={["Level", "Name", "Stimulus", "Language", "Targets", "Media", ""]}
          rows={tasks.map((t) => [`L${t.level}`, t.name, t.stimulusType,
            t.languageMode === "bilingual" ? "EN + HI" : "English",
            `≥${t.accuracyTarget}%${t.englishTarget ? ` · ≥${t.englishTarget}% EN` : ""}`,
            t.stimulusType === "chat" ? "—" : t.mediaUrl ? "✓" : <Badge key="m" tone="red">Missing</Badge>,
            <Link key="e" href={`/admin/content/speaking/${t.level}`} className="text-primary hover:underline">{canEdit(me.role) ? "Edit" : "View"}</Link>])} />
      </Card>
    </>
  );
}
