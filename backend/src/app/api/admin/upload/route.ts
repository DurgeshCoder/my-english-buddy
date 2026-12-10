import { currentUser } from "@/lib/auth";
import { roleFor } from "@/lib/admin";
import { putBlob, fileUrl } from "@/lib/services/storage";
import { describeError } from "@/lib/errors";

export const maxDuration = 60;

/** Admin media upload (speaking images/videos) to Neon Object Storage. Returns { key, url }. */
export async function POST(req: Request) {
  const user = await currentUser();
  const role = user ? await roleFor(user.email) : null;
  if (!role || role === "viewer") return Response.json({ message: "Not allowed" }, { status: 403 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ message: "No file" }, { status: 400 });
  if (file.size > 50 * 1024 * 1024) return Response.json({ message: "File is larger than 50 MB" }, { status: 413 });
  if (!/^(image|video)\//.test(file.type)) return Response.json({ message: "Upload an image or a video" }, { status: 400 });
  try {
    const key = await putBlob("speaking", file.name, file);
    return Response.json({ key, url: await fileUrl(key) });
  } catch (e) {
    const d = describeError(e);
    console.error("[admin] upload failed", e);
    return Response.json({ message: d.forAdmin }, { status: d.status });
  }
}
