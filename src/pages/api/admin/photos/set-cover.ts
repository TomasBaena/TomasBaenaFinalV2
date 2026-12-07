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

  const cover = post.picture.photos.find((photo) => photo.id === mediaId);
  if (!cover) return new Response("Photo is not in this album.", { status: 400 });

  await store.updatePost(postId, { picture: { ...post.picture, cover } });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
};
