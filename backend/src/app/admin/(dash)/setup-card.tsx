import { CheckCircle2, CircleAlert, CircleDashed } from "lucide-react";
import { setupStatus } from "@/lib/setup-status";
import { Card } from "@/components/ui";

/** Shows which keys are missing from backend/.env. Hidden once everything required is set. */
export function SetupCard() {
  const items = setupStatus();
  const missingRequired = items.filter((i) => i.required && i.missing.length);
  if (!missingRequired.length) return null;
  return (
    <Card title="Setup: some keys are missing" className="mb-6">
      <p className="mb-3 text-sm text-muted-foreground">
        Features that use these services show a clear error in the app until the keys are added to <code className="rounded bg-muted px-1">backend/.env</code> and the server is restarted.
      </p>
      <ul className="divide-y">
        {items.map((i) => (
          <li key={i.name} className="flex items-start gap-3 py-2.5">
            {!i.missing.length
              ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
              : i.required ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-medium">{i.name}</span>
                <span className="text-xs text-muted-foreground">{i.purpose}{i.required ? "" : " (optional)"}</span>
              </div>
              {i.missing.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {i.missing.map((k) => <code key={k} className="rounded bg-muted px-1.5 py-0.5 text-[11px]">{k}</code>)}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
