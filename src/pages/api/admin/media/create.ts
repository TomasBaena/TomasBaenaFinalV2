import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";

function mimeFromUrl(url: string): string {
  if (url.endsWith(".png")) return "image/png";
  if (url.endsWith(".svg")) return "image/svg+xml";
  if (url.endsWith(".webp")) return "image/webp";
  if (url.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const formData = await request.formData();
  const url = String(formData.get("url") ?? "").trim();
  if (!url) return redirect("/admin/media");

  const width = Number(formData.get("width")) || 1200;
  const height = Number(formData.get("height")) || 800;
  const alt = String(formData.get("alt") ?? "").trim();

  await (await getStore()).createMedia({
    storageKey: url,
    url,
    mimeType: mimeFromUrl(url),
    width,
    height,
    alt,
  });

  return redirect("/admin/media");
};
