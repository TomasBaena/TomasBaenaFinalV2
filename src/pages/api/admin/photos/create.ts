import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";
import { dateOnly, toSlug } from "../../../../lib/admin";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const store = await getStore();
  const formData = await request.formData();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const coverMediaId = String(formData.get("coverMediaId") ?? "").trim();
  const cover = (await store.listMedia()).find((item) => item.id === coverMediaId);
  if (!title || !cover) return redirect("/admin/photos/new");

  const post = await store.createPost({
    kind: "picture",
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    title,
    summary: "",
    body: "",
    layout: null,
    status: (String(formData.get("status") ?? "draft")) as "draft" | "published",
    tags: [],
    picture: {
      cover,
      photos: [cover],
      takenAt: dateOnly(formData.get("takenAt")),
      location: String(formData.get("location") ?? "").trim() || null,
    },
  });

  return redirect(`/admin/photos/${post.id}`);
};
