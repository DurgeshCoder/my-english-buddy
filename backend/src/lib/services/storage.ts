import "server-only";
import crypto from "node:crypto";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/env";
import { ServiceError } from "@/lib/errors";

async function s3Send<T>(run: () => Promise<T>): Promise<T> {
  try { return await run(); } catch (e) {
    const err = e as { $metadata?: { httpStatusCode?: number }; name?: string; message?: string; code?: string };
    if (err?.name === "ConfigError") throw e;
    throw new ServiceError("Storage", err?.$metadata?.httpStatusCode ?? 0, `${err?.name ?? ""} ${err?.message ?? err?.code ?? ""}`.trim());
  }
}

/**
 * Neon Object Storage (S3-compatible, path-style).
 * The database stores object *keys*; URLs are made when a response is sent:
 * a signed link (default, private bucket) or a plain URL if STORAGE_PUBLIC=true.
 */
let _s3: S3Client | null = null;
function s3() {
  if (!_s3) {
    _s3 = new S3Client({
      endpoint: env.s3Endpoint,
      region: env.s3Region,
      forcePathStyle: true,
      credentials: { accessKeyId: env.s3AccessKeyId, secretAccessKey: env.s3SecretAccessKey },
    });
  }
  return _s3;
}

function safeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/-+/g, "-").slice(-80);
}

/** Uploads bytes and returns the object key. */
export async function putObject(folder: string, fileName: string, body: Uint8Array | Buffer, contentType: string, cacheSeconds = 31_536_000) {
  const key = `${folder.replace(/^\/+|\/+$/g, "")}/${crypto.randomUUID().slice(0, 8)}-${safeName(fileName)}`;
  await s3Send(() => s3().send(new PutObjectCommand({
    Bucket: env.s3Bucket, Key: key, Body: body, ContentType: contentType, CacheControl: `public, max-age=${cacheSeconds}`,
  })));
  return key;
}

export async function putBlob(folder: string, fileName: string, blob: Blob) {
  return putObject(folder, fileName, Buffer.from(await blob.arrayBuffer()), blob.type || "application/octet-stream");
}

export async function deleteObject(key: string) {
  if (!key || /^https?:\/\//.test(key)) return;
  await s3Send(() => s3().send(new DeleteObjectCommand({ Bucket: env.s3Bucket, Key: key })));
}

/** URL the app or browser can open. Full URLs saved earlier are returned unchanged. */
export async function fileUrl(key: string | null | undefined, expiresInSec = 24 * 3600): Promise<string | null> {
  if (!key) return null;
  if (/^https?:\/\//.test(key)) return key;
  if (env.storagePublic) return `${env.s3Endpoint.replace(/\/$/, "")}/${env.s3Bucket}/${key}`;
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: env.s3Bucket, Key: key }), { expiresIn: expiresInSec });
}
