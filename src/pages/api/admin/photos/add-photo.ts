import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!(await isOwner(cookies))) return new Response("Unauthorized", { status: 401 });

  const { postId, mediaId } = (await request.json()) as { postId?: string; mediaId?: string };
  if (!postId || !mediaId) return new Response("Bad request", { status: 400 });

  const store = await getStore();
  const post = await store.getPostById(postId);
  if (!post || post.kind !== "picture" || !post.picture) return new Response("Not found", { status: 404 });
  if (post.picture.photos.some((photo) => photo.id === mediaId)) return new Response(JSON.stringify({ ok: true }));

  const media = (await store.listMedia()).find((item) => item.id === mediaId);
  if (!media) return new Response("Media not found", { status: 404 });

  await store.updatePost(postId, {
    picture: { ...post.picture, photos: [...post.picture.photos, media] },
  });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
};
