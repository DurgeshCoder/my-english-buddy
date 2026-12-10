"use client";
import { useState, useTransition } from "react";
import { aiDraftPassage, savePassage } from "@/app/admin/actions";
import { btn, btnSecondary, input, label } from "@/components/ui";

type Props = {
  id: string; streamId: string; level: number; title: string; body: string; status: string; canEdit: boolean;
  streams: { id: string; name: string }[]; levels: { level: number; readingName: string; targetWords: number; targetParagraphs: number }[];
};

export function PassageForm(p: Props) {
  const [streamId, setStreamId] = useState(p.streamId);
  const [level, setLevel] = useState(p.level);
  const [title, setTitle] = useState(p.title);
  const [body, setBody] = useState(p.body);
  const [topic, setTopic] = useState("");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const target = p.levels.find((l) => l.level === level);
  const words = body.split(/\s+/).filter(Boolean).length;
  const paras = body.split(/\n\s*\n/).filter((x) => x.trim()).length;

  return (
    <form action={savePassage} className="space-y-4">
      <input type="hidden" name="id" value={p.id} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={label}>Stream</label>
          <select name="streamId" value={streamId} onChange={(e) => setStreamId(e.target.value)} className={input} disabled={!p.canEdit}>
            {p.streams.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label className={label}>Level</label>
          <select name="level" value={level} onChange={(e) => setLevel(Number(e.target.value))} className={input} disabled={!p.canEdit}>
            {p.levels.map((l) => <option key={l.level} value={l.level}>L{l.level} · {l.readingName}</option>)}</select></div>
        <div><label className={label}>Status</label>
          <select name="status" defaultValue={p.status} className={input} disabled={!p.canEdit}>
            <option value="draft">Draft (hidden from learners)</option><option value="published">Published</option></select></div>
      </div>
      <div><label className={label}>Title</label><input name="title" value={title} onChange={(e) => setTitle(e.target.value)} className={input} required disabled={!p.canEdit} /></div>
      <div>
        <label className={label}>Passage — leave a blank line between paragraphs</label>
        <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={16} className={`${input} font-serif text-base leading-7`} required disabled={!p.canEdit} />
        <div className={`mt-1 text-xs ${target && Math.abs(words - target.targetWords) > target.targetWords * 0.2 ? "text-amber-600" : "text-muted-foreground"}`}>
          {paras} paragraphs · {words} words {target && `(target: ${target.targetParagraphs} paragraphs, ~${target.targetWords} words)`}
        </div>
      </div>
      {p.canEdit && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-muted/40 p-4">
          <div className="min-w-64 flex-1"><label className={label}>AI draft — optional topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. How a compiler works" className={input} /></div>
          <button type="button" disabled={pending} className={btnSecondary}
            onClick={() => start(async () => {
              setErr(null);
              try {
                const d = await aiDraftPassage(streamId, level, topic);
                if ("error" in d) setErr(d.error); else { setTitle(d.title); setBody(d.body); }
              } catch { setErr("AI draft failed. See the server log."); }
            })}>{pending ? "Writing…" : "✨ Draft with AI"}</button>
          <span className="text-xs text-muted-foreground">Replaces the text above. Review it before publishing.</span>
        </div>
      )}
      {err && <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">{err}</p>}
      {p.canEdit && <button className={btn}>Save passage</button>}
    </form>
  );
}
