import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  media,
  picturePhotos,
  pictures,
  postTags,
  posts,
  projects,
  tags,
} from "@/lib/db/schema";
import { seedMedia, seedPosts } from "./fixtures";

function slugify(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function ensureTag(db: ReturnType<typeof getDb>, name: string): Promise<string> {
  const slug = slugify(name);
  await db.insert(tags).values({ id: crypto.randomUUID(), slug, name }).onConflictDoNothing({ target: tags.slug });
  const [row] = await db.select({ id: tags.id }).from(tags).where(eq(tags.slug, slug));
  return row.id;
}

/** Seeds the placeholder content once, so a fresh deploy is not an empty site. */
export async function seedIfEmpty(): Promise<void> {
  const db = getDb();
  const existing = await db.select({ id: posts.id }).from(posts).limit(1);
  if (existing.length > 0) return;

  for (const item of seedMedia) {
    await db.insert(media).values({
      id: item.id,
      storageKey: item.storageKey,
      mimeType: item.mimeType,
      width: item.width,
      height: item.height,
      alt: item.alt,
    }).onConflictDoNothing({ target: media.id });
  }

  for (const post of seedPosts) {
    await db.insert(posts).values({
      id: post.id,
      kind: post.kind,
      slug: post.slug,
      title: post.title,
      summary: post.summary,
      body: post.body,
      layout: post.layout,
      status: post.status,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      coverMediaId: post.cover?.id ?? null,
    }).onConflictDoNothing({ target: posts.id });

    for (const name of post.tags) {
      const tagId = await ensureTag(db, name);
      await db.insert(postTags).values({ postId: post.id, tagId }).onConflictDoNothing();
    }

    if (post.project) {
      await db.insert(projects).values({
        postId: post.id,
        role: post.project.role,
        stack: post.project.stack,
        repoUrl: post.project.repoUrl,
        liveUrl: post.project.liveUrl,
        featured: post.project.featured,
      }).onConflictDoNothing({ target: projects.postId });
    }

    if (post.picture) {
      await db.insert(pictures).values({
        postId: post.id,
        coverMediaId: post.picture.cover.id,
        takenAt: post.picture.takenAt,
        location: post.picture.location,
      }).onConflictDoNothing({ target: pictures.postId });

      for (const [position, photo] of post.picture.photos.entries()) {
        await db.insert(picturePhotos).values({
          picturePostId: post.id,
          mediaId: photo.id,
          position,
        }).onConflictDoNothing();
      }
    }
  }
}
