import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!(await isOwner(cookies))) return new Response("Unauthorized", { status: 401 });

  const { postId, orderedIds } = (await request.json()) as { postId?: string; orderedIds?: string[] };
  if (!postId || !Array.isArray(orderedIds)) return new Response("Bad request", { status: 400 });

  const store = await getStore();
  const post = await store.getPostById(postId);
  if (!post || post.kind !== "picture" || !post.picture) return new Response("Not found", { status: 404 });

  const byId = new Map(post.picture.photos.map((photo) => [photo.id, photo]));
  const photos = orderedIds
    .map((mediaId) => byId.get(mediaId))
    .filter((photo): photo is NonNullable<typeof photo> => photo !== undefined);

  await store.updatePost(postId, { picture: { ...post.picture, photos } });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
};
