import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";
import { list, toSlug } from "../../../../lib/admin";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const formData = await request.formData();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  if (!id || !title) return redirect("/admin/notes");

  await (await getStore()).updatePost(id, {
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    title,
    summary: String(formData.get("summary") ?? "").trim(),
    body: String(formData.get("body") ?? ""),
    status: (String(formData.get("status") ?? "draft")) as "draft" | "published",
    tags: list(formData.get("tags")),
  });

  return redirect(`/admin/notes/${id}`);
};
