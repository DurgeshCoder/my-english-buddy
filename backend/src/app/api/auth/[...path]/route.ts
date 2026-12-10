import { getAuth } from "@/lib/auth";
import { env } from "@/env";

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
    const h = getAuth().handler();
    return h[method](await withOrigin(req), ctx);
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const DELETE = handle("DELETE");
export const PATCH = handle("PATCH");
