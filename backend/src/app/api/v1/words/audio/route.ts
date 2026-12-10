import { route, requireUser, HttpError } from "@/lib/api";
import { wordAudioUrl } from "@/lib/domain/passage-audio";

/** GET /api/v1/words/audio?word=consensus  ->  { url } (AI pronunciation, cached) */
export const GET = route(async (req) => {
  await requireUser(req);
  const word = new URL(req.url).searchParams.get("word") ?? "";
  if (!word.trim()) throw new HttpError(400, "word is required", "invalid_input");
  return Response.json({ url: await wordAudioUrl(word) });
});
