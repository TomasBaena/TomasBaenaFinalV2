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

  const picture = post.picture;
  if (picture.photos.length <= 1) return new Response("An album needs at least one photo.", { status: 400 });

  const photos = picture.photos.filter((photo) => photo.id !== mediaId);
  const cover = picture.cover.id === mediaId ? photos[0] : picture.cover;

  await store.updatePost(postId, { picture: { ...picture, photos, cover } });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
};
