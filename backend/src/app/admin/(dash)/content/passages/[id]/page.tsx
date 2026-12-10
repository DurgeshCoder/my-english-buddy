import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin, canEdit } from "@/lib/admin";
import { getLevels, getStreams } from "@/lib/domain/settings";
import { deletePassage, makePassageAudio } from "@/app/admin/actions";
import { Card, PageHeader, btnDanger, btnSecondary } from "@/components/ui";
import { PassageForm } from "./passage-form";
import { withAudioUrls } from "@/lib/domain/passage-audio";

export default async function PassagePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ stream?: string; level?: string; saved?: string }> }) {
  const me = await requireAdmin("viewer");
  const { id } = await params;
  const sp = await searchParams;
  const [STREAMS, LEVELS] = await Promise.all([getStreams(), getLevels()]);
  const isNew = id === "new";
  const [p] = isNew ? [null] : await db.select().from(schema.passages).where(eq(schema.passages.id, id));
  if (!isNew && !p) notFound();
  const editable = canEdit(me.role);
  const audio = p?.audio ? await withAudioUrls(p.audio).catch(() => null) : null;
  return (
    <>
      <PageHeader title={isNew ? "New passage" : p!.title} subtitle={isNew ? "Write or draft with AI, then publish." : `${STREAMS.find((s) => s.id === p!.streamId)?.name} · Level ${p!.level}`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card>
          <PassageForm id={id} canEdit={editable}
            streamId={p?.streamId ?? sp.stream ?? STREAMS[0]?.id ?? ""} level={p?.level ?? Number(sp.level ?? 1)}
            title={p?.title ?? ""} body={p ? p.paragraphs.join("\n\n") : ""} status={p?.status ?? "draft"}
            streams={STREAMS.map((s) => ({ id: s.id, name: s.active ? s.name : `${s.name} (hidden)` }))} levels={LEVELS} />
        </Card>
        {!isNew && (
          <div className="space-y-6">
            <Card title="AI read-aloud audio">
              {audio ? (
                <div className="space-y-2">{audio.map((a, i) => (
                  <div key={i}><div className="mb-1 text-xs text-muted-foreground">Paragraph {i + 1} · {a.timings.length} word timings</div><audio controls src={a.url} className="w-full" /></div>
                ))}</div>
              ) : <p className="text-sm text-muted-foreground">Not generated yet. It is also created automatically the first time a learner opens the passage.</p>}
              {editable && <form action={makePassageAudio} className="mt-3"><input type="hidden" name="id" value={id} /><button className={btnSecondary}>{p!.audio ? "Regenerate audio" : "Generate audio"}</button></form>}
            </Card>
            {editable && (
              <Card title="Delete">
                <p className="mb-3 text-sm text-muted-foreground">Only possible when no learner has attempted it. Otherwise set it to draft.</p>
                <form action={deletePassage}><input type="hidden" name="id" value={id} /><button className={btnDanger}>Delete passage</button></form>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
