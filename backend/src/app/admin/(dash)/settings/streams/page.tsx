import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { getStreams } from "@/lib/domain/settings";
import { PageHeader, Badge } from "@/components/ui";
import { FadeIn } from "@/components/bits/fade-in";
import { SpotlightCard } from "@/components/bits/spotlight-card";
import { StreamIcon } from "@/components/stream-icon";
import { StreamDrawer } from "./stream-drawer";

export default async function StreamsSettingsPage() {
  await requireAdmin("admin");
  const streams = await getStreams();
  const counts = await db.execute(sql`
    SELECT s.id,
      (SELECT count(*) FROM profiles p WHERE p.stream_id = s.id)::int AS learners,
      (SELECT count(*) FROM passages ps WHERE ps.stream_id = s.id AND ps.status = 'published')::int AS live
    FROM streams s`);
  const byId = new Map((counts.rows as { id: string; learners: number; live: number }[]).map((r) => [r.id, r]));
  const nextOrder = Math.max(0, ...streams.map((s) => s.sortOrder)) + 1;

  return (
    <>
      <PageHeader title="Streams" subtitle="Study tracks learners choose. Hidden streams stay for existing learners but aren't offered to new ones."
        actions={<StreamDrawer nextOrder={nextOrder} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {streams.map((s, i) => {
          const c = byId.get(s.id);
          return (
            <FadeIn key={s.id} index={i} className="h-full">
              <SpotlightCard className="h-full" color={`${s.accentColor}22`}>
                <div className="flex items-start gap-3">
                  <StreamIcon icon={s.icon} color={s.accentColor} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">{s.name}</span>
                      {!s.active && <Badge tone="amber">Hidden</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">ID: <code>{s.id}</code> · order {s.sortOrder}</div>
                    {s.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-2 text-xs">
                    <Badge>{c?.learners ?? 0} learners</Badge>
                    <Badge tone={(c?.live ?? 0) >= 10 ? "green" : "indigo"}>{c?.live ?? 0}/10 passages live</Badge>
                  </div>
                  <StreamDrawer nextOrder={nextOrder} stream={{ id: s.id, name: s.name, description: s.description, accentColor: s.accentColor, icon: s.icon, sortOrder: s.sortOrder, active: s.active }} />
                </div>
              </SpotlightCard>
            </FadeIn>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">After adding a stream, create its 10 passages in Content (or run <code>npm run content:draft -- &lt;id&gt;</code>).</p>
    </>
  );
}
