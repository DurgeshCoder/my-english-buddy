"use client";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAppSettings } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { AppSettings } from "@/lib/domain/settings";

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint: string; defaultChecked: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors hover:bg-muted/40">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
      </div>
      <input type="checkbox" name={name} checked={on} onChange={(e) => setOn(e.target.checked)} className="sr-only" />
      <span aria-hidden className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-primary" : "bg-input"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5.5" : "translate-x-0.5"}`} />
      </span>
    </label>
  );
}

export function SettingsForm({ s }: { s: AppSettings }) {
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-6" action={async (fd) => {
      setBusy(true);
      try { await saveAppSettings(fd); toast.success("Settings saved"); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save"); }
      finally { setBusy(false); }
    }}>
      <section className="grid gap-4 sm:grid-cols-2">
        <div><Label>Free levels</Label><Input name="freeLevels" type="number" min={0} max={10} defaultValue={s.freeLevels} />
          <p className="mt-1 text-xs text-muted-foreground">Levels 1 to this number are free for everyone.</p></div>
        <div><Label>Default daily goal</Label><Input name="defaultDailyGoal" type="number" min={1} max={10} defaultValue={s.defaultDailyGoal} />
          <p className="mt-1 text-xs text-muted-foreground">Practice sessions per day for new learners.</p></div>
        <div><Label>Price per level (₹)</Label><Input name="levelPriceInr" type="number" min={0} defaultValue={s.levelPriceInr} />
          <p className="mt-1 text-xs text-muted-foreground">Shown in the app. Play Console prices are set separately when payments are built.</p></div>
        <div><Label>Monthly plan (₹)</Label><Input name="monthlyPriceInr" type="number" min={0} defaultValue={s.monthlyPriceInr} /></div>
      </section>
      <section className="grid gap-3">
        <Toggle name="unlockAllLevels" defaultChecked={s.unlockAllLevels} label="Unlock all levels for everyone" hint="For testing or a free trial period. Turn off before launch." />
        <Toggle name="storeRecordings" defaultChecked={s.storeRecordings} label="Keep learner recordings" hint="Saves each recording to Neon Object Storage. Uses storage space." />
      </section>
      <div className="flex justify-end"><Button disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />} Save settings</Button></div>
    </form>
  );
}
