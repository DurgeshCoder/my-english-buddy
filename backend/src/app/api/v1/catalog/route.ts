import { route } from "@/lib/api";
import { catalog } from "@/lib/domain/views";

/** Public: streams and the level ladder (used on onboarding before sign-in). */
export const GET = route(async () => Response.json(await catalog()));
