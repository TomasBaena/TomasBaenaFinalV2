"use server";

import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/session";
import { getStore } from "@/lib/content";

function mimeFromUrl(url: string): string {
  if (url.endsWith(".png")) return "image/png";
  if (url.endsWith(".svg")) return "image/svg+xml";
  if (url.endsWith(".webp")) return "image/webp";
  if (url.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

/** Mock-phase intake: a URL instead of a file. Replaced by signed R2 uploads at M6. */
export async function addMediaFromUrl(formData: FormData): Promise<void> {
  await requireOwner();

  const url = String(formData.get("url") ?? "").trim();
  if (!url) throw new Error("An image URL is required.");

  const width = Number(formData.get("width")) || 1200;
  const height = Number(formData.get("height")) || 800;
  const alt = String(formData.get("alt") ?? "").trim();

  await (
    await getStore()
  ).createMedia({
    storageKey: url,
    url,
    mimeType: mimeFromUrl(url),
    width,
    height,
    alt,
  });

  redirect("/admin/media");
}

export async function deleteMedia(id: string): Promise<void> {
  await requireOwner();
  await (await getStore()).deleteMedia(id);
  redirect("/admin/media");
}
