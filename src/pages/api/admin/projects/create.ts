import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";
import { list, toSlug } from "../../../../lib/admin";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const formData = await request.formData();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  if (!title) return redirect("/admin/projects/new");

  const post = await (await getStore()).createPost({
    kind: "project",
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    title,
    summary: String(formData.get("summary") ?? "").trim(),
    body: String(formData.get("body") ?? ""),
    status: (String(formData.get("status") ?? "draft")) as "draft" | "published",
    tags: list(formData.get("tags")),
    layout: null,
    project: {
      role: String(formData.get("role") ?? "").trim() || null,
      stack: list(formData.get("stack")),
      repoUrl: String(formData.get("repoUrl") ?? "").trim() || null,
      liveUrl: String(formData.get("liveUrl") ?? "").trim() || null,
      featured: formData.get("featured") === "on",
    },
  });

  return redirect(`/admin/projects/${post.id}`);
};
