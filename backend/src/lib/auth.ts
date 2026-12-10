import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { env } from "@/env";

let _auth: ReturnType<typeof createNeonAuth> | null = null;

/**
 * Neon Managed Better Auth. Accounts, sessions and sign-in emails are handled by Neon;
 * this app proxies auth calls through /api/auth/* and reads the session from cookies.
 * Created lazily so `next build` works without the environment variables.
 */
export function getAuth() {
  if (!_auth) {
    _auth = createNeonAuth({
      baseUrl: env.neonAuthBaseUrl,
      cookies: { secret: env.neonAuthCookieSecret },
    });
  }
  return _auth;
}

export type SessionUser = { id: string; email: string; name: string; image: string | null };

/** The signed-in person for this request (cookie session), or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const { data } = await getAuth().getSession();
  const u = data?.user;
  if (!u) return null;
  return { id: u.id, email: (u.email ?? "").toLowerCase(), name: u.name ?? "", image: u.image ?? null };
}
