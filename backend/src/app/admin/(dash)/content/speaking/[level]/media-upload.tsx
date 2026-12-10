"use client";
import { useState } from "react";
import { btnSecondary, input, label } from "@/components/ui";

/** Uploads an image or video to Neon Object Storage and keeps its object key in the form. */
export function MediaUpload({ initialKey, initialUrl, type, disabled }: { initialKey: string; initialUrl: string | null; type: string; disabled: boolean }) {
  const [key, setKey] = useState(initialKey);
  const [preview, setPreview] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(file: File) {
    setBusy(true); setErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Upload failed");
      setKey(json.key);
      setPreview(json.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className={label}>Media ({type === "video" ? "MP4 video, short, under 50 MB" : "image"}) — stored in Neon Object Storage</label>
      <input name="mediaUrl" value={key} onChange={(e) => { setKey(e.target.value); setPreview(null); }} className={input} placeholder="speaking/xxxx-file.jpg" disabled={disabled} />
      {!disabled && (
        <label className={`${btnSecondary} cursor-pointer`}>
          {busy ? "Uploading…" : "Upload file"}
          <input type="file" accept={type === "video" ? "video/mp4,video/webm" : "image/*"} className="hidden" disabled={busy}
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
      )}
      {err && <p className="text-sm text-rose-600">{err}</p>}
      {preview && (type === "video"
        ? <video src={preview} controls className="mt-2 max-h-56 rounded-lg" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={preview} alt="" className="mt-2 max-h-56 rounded-lg" />)}
    </div>
  );
}
