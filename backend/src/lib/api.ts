import { ZodError } from "zod";
import { describeError } from "@/lib/errors";
import { db, schema } from "@/db";
import { currentUser, type SessionUser } from "@/lib/auth";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "error") {
    super(message);
  }
}

// Avoid writing to the learners table on every request.
const seen = new Map<string, number>();

/** Creates or refreshes the app's learner row for a signed-in person. */
export async function syncLearner(u: SessionUser) {
  const last = seen.get(u.id);
  if (last && Date.now() - last < 10 * 60_000) return;
  await db.insert(schema.learners)
    .values({ id: u.id, email: u.email, name: u.name, image: u.image })
    .onConflictDoUpdate({ target: schema.learners.id, set: { email: u.email, image: u.image, lastSeenAt: new Date() } });
  seen.set(u.id, Date.now());
}

/** Returns the signed-in learner (Neon Auth session cookie), or throws 401. */
export async function requireUser(_req: Request): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Sign in required", "unauthorized");
  await syncLearner(user);
  return user;
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler with JSON error responses. */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.code, message: e.message }, { status: e.status });
      if (e instanceof ZodError) return Response.json({ error: "invalid_input", message: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }, { status: 400 });
      const d = describeError(e);
      console.error(`[api] ${req.method} ${new URL(req.url).pathname} → ${d.status} ${d.code}: ${d.forAdmin}`);
      if (d.code === "server_error") console.error(e);
      return Response.json({ error: d.code, message: d.forLearner }, { status: d.status });
    }
  };
}
