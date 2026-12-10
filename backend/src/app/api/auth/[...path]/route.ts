import { getAuth } from "@/lib/auth";
import { env } from "@/env";
import { describeError } from "@/lib/errors";

/**
 * Proxies auth calls (sign-in, email OTP, sign-out, get-session, ...) to Neon Managed
 * Better Auth and sets the session cookies on this domain.
 *
 * The mobile app sends no Origin header, so every request is given this backend's
 * public URL (APP_URL) as its origin. Add APP_URL in Neon console > Auth > Trusted domains.
 */
type Ctx = { params: Promise<{ path: string[] }> };

async function withOrigin(req: Request): Promise<Request> {
  const headers = new Headers(req.headers);
  if (!headers.get("origin")) headers.set("origin", env.appUrl);
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(req.url, { method: req.method, headers, body: hasBody ? await req.arrayBuffer() : undefined });
}

function handle(method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") {
  return async (req: Request, ctx: Ctx) => {
    try {
      const h = getAuth().handler();
      return await h[method](await withOrigin(req), ctx);
    } catch (e) {
      const d = describeError(e);
      console.error(`[auth] ${method} ${new URL(req.url).pathname} → ${d.status}: ${d.forAdmin}`);
      const message = d.code === "server_error" ? "Sign-in is not working right now. Please try again." : d.forLearner;
      return Response.json({ error: d.code, message }, { status: d.code === "server_error" ? 502 : d.status });
    }
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const DELETE = handle("DELETE");
export const PATCH = handle("PATCH");
