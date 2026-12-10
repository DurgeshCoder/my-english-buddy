import { z } from "zod";
import { db, schema } from "@/db";
import { route, requireUser } from "@/lib/api";

const Body = z.object({
  events: z.array(z.object({ name: z.string().min(1).max(60), props: z.record(z.string(), z.unknown()).optional() })).max(50),
});

/** Batched analytics events from the app (screen views, paywall shown, ...). */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const { events } = Body.parse(await req.json());
  if (events.length) {
    await db.insert(schema.events).values(events.map((e) => ({ userId: user.id, name: e.name, props: e.props ?? {} })));
  }
  return Response.json({ ok: true });
});
