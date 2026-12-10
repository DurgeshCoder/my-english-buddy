"use client";
import { useState, useTransition } from "react";
import { AudioLines, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { makePassageAudio } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

export function AudioButton({ id, again }: { id: string; again: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="mt-3 space-y-2">
      <Button variant="secondary" disabled={pending} onClick={() => start(async () => {
        setErr(null);
        try {
          const r = await makePassageAudio(id);
          if (r.error) { setErr(r.error); toast.error("Audio not created"); }
          else toast.success(`Audio ready for ${r.paragraphs} paragraph${r.paragraphs === 1 ? "" : "s"}`);
        } catch { setErr("Audio generation failed. See the server log."); }
      })}>
        {pending ? <Loader2 className="animate-spin" /> : <AudioLines />} {pending ? "Creating audio…" : again ? "Regenerate audio" : "Generate audio"}
      </Button>
      {err && <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">{err}</p>}
    </div>
  );
}
