/**
 * Errors that explain themselves. Route handlers (lib/api.ts) and admin pages turn
 * these into clear messages instead of a generic "something went wrong".
 */

/** A required environment variable (an API key, URL, ...) is not set. */
export class ConfigError extends Error {
  constructor(public key: string) {
    super(`Missing environment variable ${key}. Add it to backend/.env (see .env.example) and restart the server.`);
    this.name = "ConfigError";
  }
}

export type ServiceName = "Azure Speech" | "OpenAI" | "SpeechSuper" | "Storage";

/** An outside service (Azure, OpenAI, ...) refused or failed a request. */
export class ServiceError extends Error {
  constructor(public service: ServiceName, public status: number, public detail: string) {
    super(`${service} error ${status}: ${detail.slice(0, 300)}`);
    this.name = "ServiceError";
  }
}

/** Runs fetch and turns network failures into a ServiceError. */
export async function serviceFetch(service: ServiceName, url: string, init: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    throw new ServiceError(service, 0, `could not connect (${(e as Error).cause ? String((e as { cause: { code?: string } }).cause.code ?? "") : (e as Error).message})`);
  }
  if (!res.ok) throw new ServiceError(service, res.status, await res.text().catch(() => ""));
  return res;
}

const isDev = process.env.NODE_ENV !== "production";

function serviceHint(e: ServiceError) {
  if (e.status === 0) return `Can't reach ${e.service}. Check the server's internet connection.`;
  if (e.status === 401 || e.status === 403) return `${e.service} rejected the API key. Check the key (and region) in backend/.env.`;
  if (e.status === 429) return `${e.service} limit reached (free quota or rate limit). Wait a little or check billing.`;
  if (e.status === 402) return `${e.service} account has no credit. Add billing.`;
  if (e.status >= 500) return `${e.service} is having problems right now. Try again in a minute.`;
  return `${e.service} could not process the request (${e.status}).`;
}

function dbProblem(e: unknown): string | null {
  const err = e as { message?: string; cause?: { code?: string; message?: string } };
  const code = err?.cause?.code ?? "";
  const msg = `${err?.message ?? ""} ${err?.cause?.message ?? ""}`;
  if (["ENOTFOUND", "ECONNREFUSED", "ETIMEDOUT", "ECONNRESET", "EAI_AGAIN"].includes(code) || /connect|timeout/i.test(msg) && /database|postgres|neon/i.test(msg)) {
    return "Can't reach the database. Check DATABASE_URL and the internet connection.";
  }
  if (code === "42P01" || /relation .* does not exist/i.test(msg)) return "Database tables are missing. Run `npm run db:push`.";
  if (code === "42703" || /column .* does not exist/i.test(msg)) return "Database is out of date. Run `npm run db:push`.";
  return null;
}

/**
 * What to tell the caller about an unexpected error.
 * - forLearner: short, calm text for the Android app (no key names in production).
 * - forAdmin: what to fix.
 */
export function describeError(e: unknown): { status: number; code: string; forLearner: string; forAdmin: string } {
  if (e instanceof ConfigError) {
    return {
      status: 503, code: "not_configured",
      forLearner: isDev ? `This feature isn't set up yet: ${e.key} is missing on the server.` : "This feature isn't available right now. Please try again later.",
      forAdmin: e.message,
    };
  }
  if (e instanceof ServiceError) {
    const hint = serviceHint(e);
    const busy = e.status === 429 || e.status === 0 || e.status >= 500;
    return {
      status: busy ? 503 : 502, code: "service_error",
      forLearner: isDev ? hint : busy ? "The scoring service is busy. Please try again in a minute." : "This feature isn't available right now. Please try again later.",
      forAdmin: `${hint} (${e.message})`,
    };
  }
  const db = dbProblem(e);
  if (db) return { status: 503, code: "database_error", forLearner: isDev ? db : "We're having trouble on our side. Please try again shortly.", forAdmin: db };
  return {
    status: 500, code: "server_error",
    forLearner: "Something went wrong. Please try again.",
    forAdmin: (e as Error)?.message || "Unexpected error. See the server log.",
  };
}
