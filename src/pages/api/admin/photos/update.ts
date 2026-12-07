import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";
import { dateOnly, toSlug } from "../../../../lib/admin";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const store = await getStore();
  const formData = await request.formData();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const coverMediaId = String(formData.get("coverMediaId") ?? "").trim();
  const cover = (await store.listMedia()).find((item) => item.id === coverMediaId);
  if (!id || !title || !cover) return redirect("/admin/photos");

  const post = await store.getPostById(id);
  if (!post || post.kind !== "picture" || !post.picture) return redirect("/admin/photos");

  const existingPhotos = post.picture.photos;
  const photos = existingPhotos.some((photo) => photo.id === cover.id)
    ? existingPhotos
    : [cover, ...existingPhotos];

  await store.updatePost(id, {
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    title,
    status: (String(formData.get("status") ?? "draft")) as "draft" | "published",
    picture: {
      cover,
      photos,
      takenAt: dateOnly(formData.get("takenAt")),
      location: String(formData.get("location") ?? "").trim() || null,
    },
  });

  return redirect(`/admin/photos/${id}`);
};
