import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin, canEdit } from "@/lib/admin";
import { saveSpeakingTask } from "@/app/admin/actions";
import { Card, PageHeader, btn, input, label } from "@/components/ui";
import { MediaUpload } from "./media-upload";
import { fileUrl } from "@/lib/services/storage";

export default async function SpeakingTaskPage({ params, searchParams }: { params: Promise<{ level: string }>; searchParams: Promise<{ saved?: string }> }) {
  const me = await requireAdmin("viewer");
  const level = Number((await params).level);
  const saved = (await searchParams).saved;
  const [t] = await db.select().from(schema.speakingTasks).where(eq(schema.speakingTasks.level, level));
  if (!t) notFound();
  const off = !canEdit(me.role);
  const field = (name: string, title: string, value: string | number, type = "text") => (
    <div><label className={label}>{title}</label><input name={name} type={type} defaultValue={value} className={input} disabled={off} /></div>
  );
  return (
    <>
      <PageHeader title={`Speaking Level ${t.level} · ${t.name}`} subtitle={`Phase ${t.phase} · shown to every stream`} />
      <Card>
        <form action={saveSpeakingTask} className="space-y-4">
          <input type="hidden" name="level" value={t.level} />
          <div className="grid gap-4 sm:grid-cols-3">
            {field("name", "Short name", t.name)}
            <div className="sm:col-span-2">{field("title", "Title", t.title)}</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className={label}>Stimulus</label>
              <select name="stimulusType" defaultValue={t.stimulusType} className={input} disabled={off}>
                <option value="chat">AI conversation (no media)</option><option value="image">Image</option><option value="video">Video</option></select></div>
            <div><label className={label}>Language</label>
              <select name="languageMode" defaultValue={t.languageMode} className={input} disabled={off}>
                <option value="bilingual">English + Hindi allowed</option><option value="english">English only</option></select></div>
            {field("requiredResponses", "Good answers needed to pass", t.requiredResponses, "number")}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("accuracyTarget", "Answer accuracy target (%)", t.accuracyTarget, "number")}
            {field("englishTarget", "English share target (%) — 0 = none", t.englishTarget, "number")}
          </div>
          <MediaUpload initialKey={t.mediaUrl ?? ""} initialUrl={await fileUrl(t.mediaUrl).catch(() => null)} type={t.stimulusType} disabled={off} />
          {field("mediaCaption", "Media description (shown as caption, and given to the AI grader)", t.mediaCaption ?? "")}
          <div><label className={label}>AI coach opening line</label><textarea name="coachPrompt" defaultValue={t.coachPrompt} rows={3} className={input} disabled={off} /></div>
          {field("goal", "Goal shown to the learner", t.goal)}
          <div><label className={label}>Speaking prompts — one per line</label><textarea name="prompts" defaultValue={t.prompts.join("\n")} rows={5} className={input} disabled={off} /></div>
          <div><label className={label}>Grading rubric for the AI (not shown to learners)</label><textarea name="rubric" defaultValue={t.rubric} rows={4} className={input} disabled={off} /></div>
          {!off && <button className={btn}>Save task</button>}
        </form>
      </Card>
    </>
  );
}
