"use client";
import { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAppSettings } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { AppSettings } from "@/lib/domain/settings";

type ProviderInfo = { id: string; name: string; description: string; envKeys: string[]; configured: boolean };

function ProviderPicker({ providers, defaultValue }: { providers: ProviderInfo[]; defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Pronunciation scoring provider">
      {providers.map((p) => {
        const on = value === p.id;
        return (
          <label key={p.id} className={`relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-all ${on ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "hover:bg-muted/40"}`}>
            <input type="radio" name="scoringProvider" value={p.id} checked={on} onChange={() => setValue(p.id)} className="sr-only" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">{p.name}</span>
              {p.configured
                ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="size-3" /> Keys added</span>
                : <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"><KeyRound className="size-3" /> Keys missing</span>}
            </div>
            <p className="text-xs text-muted-foreground">{p.description}</p>
            {!p.configured && <p className="text-[11px] text-muted-foreground">Add {p.envKeys.map((k, i) => <span key={k}>{i ? " and " : ""}<code className="rounded bg-muted px-1">{k}</code></span>)} to backend/.env, then restart.</p>}
          </label>
        );
      })}
    </div>
  );
}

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

export function SettingsForm({ s, providers }: { s: AppSettings; providers: ProviderInfo[] }) {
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
      <section className="space-y-3">
        <div>
          <div className="text-sm font-medium">Reading pronunciation scoring</div>
          <p className="mt-0.5 text-xs text-muted-foreground">Scores each word a learner reads aloud. Applies to new recordings; past scores stay as they were. Passage read-aloud audio still uses Azure.</p>
        </div>
        <ProviderPicker providers={providers} defaultValue={s.scoringProvider} />
      </section>
      <div className="flex justify-end"><Button disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />} Save settings</Button></div>
    </form>
  );
}
