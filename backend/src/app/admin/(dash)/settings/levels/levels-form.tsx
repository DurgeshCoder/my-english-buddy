"use client";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveLevels } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Level = { level: number; readingName: string; readingProfile: string; readingThreshold: number; targetParagraphs: number; targetWords: number; targetWordsPerSentence: number };

/** All 10 levels in one editable table with a single save. */
export function LevelsForm({ levels }: { levels: Level[] }) {
  const [busy, setBusy] = useState(false);
  const [goals, setGoals] = useState(levels.map((l) => l.readingThreshold));
  const notRising = goals.some((g, i) => i > 0 && g < goals[i - 1]);
  return (
    <form action={async (fd) => {
      setBusy(true);
      try { const n = await saveLevels(fd); toast.success(n ? `${n} level${n > 1 ? "s" : ""} updated` : "No changes"); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save"); }
      finally { setBusy(false); }
    }}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Level</TableHead><TableHead className="min-w-56">Name</TableHead><TableHead className="min-w-72">Language profile</TableHead>
            <TableHead>Pass goal %</TableHead><TableHead>Paragraphs</TableHead><TableHead>Words</TableHead><TableHead>Words / sentence</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {levels.map((l, i) => (
            <TableRow key={l.level}>
              <TableCell className="font-semibold">L{l.level}</TableCell>
              <TableCell><Input name={`readingName_${l.level}`} defaultValue={l.readingName} required /></TableCell>
              <TableCell><Input name={`readingProfile_${l.level}`} defaultValue={l.readingProfile} required /></TableCell>
              <TableCell><Input name={`readingThreshold_${l.level}`} type="number" min={1} max={100} value={goals[i]} className="w-20"
                onChange={(e) => setGoals((g) => g.map((x, j) => (j === i ? Number(e.target.value) : x)))} /></TableCell>
              <TableCell><Input name={`targetParagraphs_${l.level}`} type="number" min={1} max={6} defaultValue={l.targetParagraphs} className="w-20" /></TableCell>
              <TableCell><Input name={`targetWords_${l.level}`} type="number" min={30} max={800} defaultValue={l.targetWords} className="w-24" /></TableCell>
              <TableCell><Input name={`targetWordsPerSentence_${l.level}`} type="number" min={3} max={40} defaultValue={l.targetWordsPerSentence} className="w-20" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className={notRising ? "text-sm text-amber-600" : "text-sm text-muted-foreground"}>
          {notRising ? "Heads up: a level's pass goal is lower than the level before it." : "Pass goals apply to new attempts. Passage targets guide writers and the AI drafts."}
        </p>
        <Button disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />} Save levels</Button>
      </div>
    </form>
  );
}
