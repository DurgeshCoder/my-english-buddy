import { notFound } from "next/navigation";
import { and, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { levelStates, entitledLevels } from "@/lib/domain/access";
import { getLevels, getStreams } from "@/lib/domain/settings";
import { revokeAccess } from "@/app/admin/actions";
import { GrantAccessDrawer } from "./grant-drawer";
import { Badge, Card, PageHeader, Stat, Table, btnDanger, fmtDate, fmtDateTime, pct } from "@/components/ui";
import { ScoreVsGoal } from "@/components/charts";

const STATE: Record<string, { text: string; tone: "green" | "amber" | "slate" | "red" }> = {
  passed: { text: "Passed", tone: "green" }, current: { text: "In progress", tone: "amber" },
  locked_order: { text: "Locked", tone: "slate" }, locked_payment: { text: "Needs access", tone: "red" },
};

export default async function LearnerPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin("viewer");
  const { id } = await params;
  const [u] = await db.select().from(schema.learners).where(eq(schema.learners.id, id));
  if (!u) notFound();
  const [[profile], reading, speaking, entitled, ents, rAttempts, sAttempts, words] = await Promise.all([
    db.select().from(schema.profiles).where(eq(schema.profiles.userId, id)),
    levelStates(id, "reading"), levelStates(id, "speaking"), entitledLevels(id),
    db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, id)).orderBy(desc(schema.entitlements.createdAt)),
    db.select({ a: schema.readingAttempts, title: schema.passages.title }).from(schema.readingAttempts)
      .innerJoin(schema.passages, eq(schema.passages.id, schema.readingAttempts.passageId))
      .where(and(eq(schema.readingAttempts.userId, id), eq(schema.readingAttempts.status, "completed")))
      .orderBy(desc(schema.readingAttempts.completedAt)).limit(15),
    db.select().from(schema.speakingAttempts).where(eq(schema.speakingAttempts.userId, id)).orderBy(desc(schema.speakingAttempts.createdAt)).limit(15),
    db.select().from(schema.wordStats).where(and(eq(schema.wordStats.userId, id), gt(schema.wordStats.missCount, 0))).orderBy(desc(schema.wordStats.missCount)).limit(20),
  ]);
  const [STREAMS, LEVELS] = await Promise.all([getStreams(), getLevels()]);
  const stream = STREAMS.find((s) => s.id === profile?.streamId)?.name ?? "Not chosen";
  const now = new Date();
  return (
    <>
      <PageHeader title={u.name || u.email} subtitle={`${u.email} · ${stream} · joined ${fmtDate(u.createdAt)}`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Reading level" value={`L${reading.current}`} hint={`${reading.states.filter((s) => s.state === "passed").length} passed`} />
        <Stat label="Speaking level" value={`L${speaking.current}`} hint={`${speaking.states.filter((s) => s.state === "passed").length} passed`} />
        <Stat label="XP" value={profile?.xp ?? 0} />
        <Stat label="Streak" value={profile?.streakCount ? `🔥 ${profile.streakCount}` : "—"} hint={profile?.lastPracticeDate ? `Last practice ${profile.lastPracticeDate}` : undefined} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Reading: best score vs pass goal">
          <ScoreVsGoal data={LEVELS.map((l) => ({ label: `L${l.level}`, score: reading.states[l.level - 1].bestScore, goal: l.readingThreshold }))} />
        </Card>
        <Card title="Level status">
          <Table head={["Level", "Reading", "Best", "Speaking", "Best (EN)"]}
            rows={LEVELS.map((l) => {
              const r = reading.states[l.level - 1]; const s = speaking.states[l.level - 1];
              return [`L${l.level}`, <Badge key="r" tone={STATE[r.state].tone}>{STATE[r.state].text}</Badge>, pct(r.bestScore),
                <Badge key="s" tone={STATE[s.state].tone}>{STATE[s.state].text}</Badge>,
                s.bestScore === null ? "—" : `${s.bestScore}% (${s.bestEnglishRatio ?? "—"}% EN)`];
            })} />
        </Card>
      </div>

      <Card title="Level access" className="mt-6" right={me.role === "admin" ? <GrantAccessDrawer userId={id} name={u.name || u.email} /> : undefined}>
        <p className="mb-4 text-sm text-muted-foreground">Open levels: <b className="text-foreground">{[...entitled].sort((a, b) => a - b).map((l) => `L${l}`).join(", ")}</b>. Payments aren&apos;t built yet; admins grant paid levels here.</p>
        <Table head={["Access", "Source", "Expires", "Granted by", "Note", ""]} empty="No grants. Levels 1–3 are free."
          rows={ents.map((e) => {
            const active = !e.revokedAt && (!e.expiresAt || e.expiresAt > now);
            return [e.kind === "all_access" ? "All levels" : `Level ${e.level}`, e.source, e.expiresAt ? fmtDate(e.expiresAt) : "Never",
              e.grantedBy ?? "—", e.note ?? "",
              active && me.role === "admin"
                ? <form key="f" action={revokeAccess}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="userId" value={id} /><button className={btnDanger}>Revoke</button></form>
                : <Badge key="b">{e.revokedAt ? "Revoked" : "Expired"}</Badge>];
          })} />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Recent reading attempts">
          <Table head={["When", "Level", "Passage", "Accuracy", "Red words"]}
            rows={rAttempts.map(({ a, title }) => [fmtDateTime(a.completedAt), `L${a.level}`, title,
              <span key="a" className={a.passed ? "font-medium text-emerald-600" : ""}>{pct(a.accuracy)}</span>, a.redWords.length])} />
        </Card>
        <Card title="Recurring red words">
          <div className="flex flex-wrap gap-2">
            {words.length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
            {words.map((w) => <span key={w.word} className="rounded-full bg-rose-500/10 px-3 py-1 text-sm text-rose-600 dark:text-rose-400">{w.word} <b>{w.missCount}×</b></span>)}
          </div>
        </Card>
      </div>
      <Card title="Recent speaking answers" className="mt-6">
        <Table head={["When", "Level", "Prompt", "Transcript", "Accuracy", "English"]}
          rows={sAttempts.map((s) => [fmtDateTime(s.createdAt), `L${s.level}`, s.prompt,
            <span key="t" className="line-clamp-2 max-w-md text-muted-foreground">{s.transcript}</span>, `${s.answerAccuracy}%`, `${s.englishRatio}%`])} />
      </Card>
    </>
  );
}
