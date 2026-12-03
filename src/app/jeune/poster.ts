"use server";
import { redirect } from "next/navigation";
import { db, currentUser } from "@/lib/db";
import { upload, removeObject } from "@/lib/storage";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export async function uploadPoster(fd: FormData) {
  const u = await currentUser(), id = String(fd.get("id")), file = fd.get("file");
  const f = await db.fast.findFirst({ where: { id, userId: u.id } });
  if (!f || !(file instanceof File) || !EXT[file.type] || !file.size || file.size > 4_000_000) redirect(`/jeune/${id}`);
  const path = `${u.id}/poster-${id}-${Date.now()}.${EXT[file.type]}`;
  try { await upload(path, file); } catch { redirect(`/jeune/${id}`); }
  if (f.posterPath) await removeObject(f.posterPath).catch(() => {});
  await db.fast.update({ where: { id }, data: { posterPath: path } });
  redirect(`/jeune/${id}`);
}