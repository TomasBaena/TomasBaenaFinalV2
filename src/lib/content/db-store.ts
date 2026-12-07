import { and, asc, eq, inArray } from "drizzle-orm";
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
import { seedIfEmpty } from "./seed";
import type { ContentStore, ListPostsOptions } from "./store";
import type { Media, PictureMeta, Post, PostInput, ProjectMeta } from "./types";

function slugify(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function toMedia(row: typeof media.$inferSelect): Media {
  return {
    id: row.id,
    storageKey: row.storageKey,
    // R2 uploads will derive the public URL from storageKey + a base domain; the
    // placeholder fixtures and URL intake store the public path directly.
    url: row.storageKey,
    mimeType: row.mimeType,
    width: row.width,
    height: row.height,
    alt: row.alt,
  };
}

/** Loads the related rows for a batch of post rows and assembles denormalised Posts. */
async function hydrate(rows: (typeof posts.$inferSelect)[]): Promise<Post[]> {
  if (rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((row) => row.id);

  const [tagRows, projectRows, pictureRows, photoRows] = await Promise.all([
    db.select({ postId: postTags.postId, name: tags.name })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(inArray(postTags.postId, ids)),
    db.select().from(projects).where(inArray(projects.postId, ids)),
    db.select().from(pictures).where(inArray(pictures.postId, ids)),
    db.select().from(picturePhotos)
      .where(inArray(picturePhotos.picturePostId, ids))
      .orderBy(asc(picturePhotos.position)),
  ]);

  const mediaIds = new Set<string>();
  for (const row of rows) if (row.coverMediaId) mediaIds.add(row.coverMediaId);
  for (const row of pictureRows) mediaIds.add(row.coverMediaId);
  for (const row of photoRows) mediaIds.add(row.mediaId);

  const mediaRows = mediaIds.size
    ? await db.select().from(media).where(inArray(media.id, [...mediaIds]))
    : [];
  const mediaById = new Map(mediaRows.map((row) => [row.id, toMedia(row)]));

  const tagsByPost = new Map<string, string[]>();
  for (const row of tagRows) {
    const list = tagsByPost.get(row.postId) ?? [];
    list.push(row.name);
    tagsByPost.set(row.postId, list);
  }

  const projectByPost = new Map<string, ProjectMeta>();
  for (const row of projectRows) {
    projectByPost.set(row.postId, {
      role: row.role,
      stack: row.stack,
      repoUrl: row.repoUrl,
      liveUrl: row.liveUrl,
      featured: row.featured,
    });
  }

  const photosByPost = new Map<string, Media[]>();
  for (const row of photoRows) {
    const photo = mediaById.get(row.mediaId);
    if (!photo) continue;
    const list = photosByPost.get(row.picturePostId) ?? [];
    list.push(photo);
    photosByPost.set(row.picturePostId, list);
  }

  const pictureByPost = new Map<string, PictureMeta>();
  for (const row of pictureRows) {
    const cover = mediaById.get(row.coverMediaId);
    if (!cover) continue; // FK guarantees this exists; skip a malformed album rather than crash.
    pictureByPost.set(row.postId, {
      takenAt: row.takenAt,
      location: row.location,
      cover,
      photos: photosByPost.get(row.postId) ?? [],
    });
  }

  return rows.map((row) => {
    const post: Post = {
      id: row.id,
      kind: row.kind,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      body: row.body,
      layout: row.layout,
      status: row.status,
      publishedAt: row.publishedAt,
      updatedAt: row.updatedAt,
      tags: tagsByPost.get(row.id) ?? [],
      cover: row.coverMediaId ? mediaById.get(row.coverMediaId) ?? null : null,
    };
    const project = projectByPost.get(row.id);
    if (project) post.project = project;
    const picture = pictureByPost.get(row.id);
    if (picture) post.picture = picture;
    return post;
  });
}

async function ensureTag(db: ReturnType<typeof getDb>, name: string): Promise<string> {
  const slug = slugify(name);
  await db.insert(tags).values({ id: crypto.randomUUID(), slug, name }).onConflictDoNothing({ target: tags.slug });
  const [row] = await db.select({ id: tags.id }).from(tags).where(eq(tags.slug, slug));
  return row.id;
}

async function replaceTags(db: ReturnType<typeof getDb>, postId: string, names: string[]): Promise<void> {
  await db.delete(postTags).where(eq(postTags.postId, postId));
  for (const name of names) {
    const tagId = await ensureTag(db, name);
    await db.insert(postTags).values({ postId, tagId }).onConflictDoNothing();
  }
}

async function replacePhotos(db: ReturnType<typeof getDb>, postId: string, photos: Media[]): Promise<void> {
  await db.delete(picturePhotos).where(eq(picturePhotos.picturePostId, postId));
  for (const [position, photo] of photos.entries()) {
    await db.insert(picturePhotos).values({ picturePostId: postId, mediaId: photo.id, position }).onConflictDoNothing();
  }
}

export async function createDbStore(): Promise<ContentStore> {
  await seedIfEmpty();

  return {
    async listPosts(options: ListPostsOptions = {}) {
      const db = getDb();
      const conditions = [];
      if (options.kind) conditions.push(eq(posts.kind, options.kind));
      if (options.status) conditions.push(eq(posts.status, options.status));

      if (options.tag) {
        const tagged = await db.select({ postId: postTags.postId })
          .from(postTags)
          .innerJoin(tags, eq(postTags.tagId, tags.id))
          .where(eq(tags.name, options.tag));
        const ids = tagged.map((row) => row.postId);
        if (ids.length === 0) return [];
        conditions.push(inArray(posts.id, ids));
      }

      const rows = await db.select().from(posts)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(posts.publishedAt, posts.updatedAt);

      // Order matches the file store: newest first by publishedAt/updatedAt string.
      const hydrated = await hydrate(rows);
      hydrated.sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
      return hydrated;
    },

    async getPostBySlug(slug) {
      const db = getDb();
      const rows = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
      const hydrated = await hydrate(rows);
      return hydrated[0] ?? null;
    },

    async getPostById(id) {
      const db = getDb();
      const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
      const hydrated = await hydrate(rows);
      return hydrated[0] ?? null;
    },

    async createPost(input: PostInput) {
      const db = getDb();
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const status = input.status ?? "draft";

      await db.insert(posts).values({
        id,
        kind: input.kind,
        slug: input.slug,
        title: input.title,
        summary: input.summary ?? "",
        body: input.body ?? "",
        layout: input.layout ?? null,
        status,
        publishedAt: status === "published" ? now : null,
        updatedAt: now,
        coverMediaId: input.cover?.id ?? null,
      });

      await replaceTags(db, id, input.tags ?? []);

      if (input.project) {
        await db.insert(projects).values({
          postId: id,
          role: input.project.role,
          stack: input.project.stack,
          repoUrl: input.project.repoUrl,
          liveUrl: input.project.liveUrl,
          featured: input.project.featured,
        });
      }

      if (input.picture) {
        await db.insert(pictures).values({
          postId: id,
          coverMediaId: input.picture.cover.id,
          takenAt: input.picture.takenAt,
          location: input.picture.location,
        });
        await replacePhotos(db, id, input.picture.photos);
      }

      return {
        id,
        kind: input.kind,
        slug: input.slug,
        title: input.title,
        summary: input.summary ?? "",
        body: input.body ?? "",
        layout: input.layout ?? null,
        status,
        publishedAt: status === "published" ? now : null,
        updatedAt: now,
        tags: input.tags ?? [],
        cover: input.cover ?? null,
        project: input.project,
        picture: input.picture,
      };
    },

    async updatePost(id, patch) {
      const db = getDb();
      const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
      const [currentPost] = await hydrate(rows);
      if (!currentPost) throw new Error(`No post with id "${id}".`);

      const now = new Date().toISOString();
      const status = patch.status ?? currentPost.status;
      const merged: Post = {
        ...currentPost,
        ...patch,
        status,
        publishedAt: currentPost.publishedAt ?? (status === "published" ? now : null),
        updatedAt: now,
      };

      await db.update(posts).set({
        slug: merged.slug,
        title: merged.title,
        summary: merged.summary,
        body: merged.body,
        layout: merged.layout,
        status: merged.status,
        publishedAt: merged.publishedAt,
        updatedAt: merged.updatedAt,
        coverMediaId: merged.cover?.id ?? null,
      }).where(eq(posts.id, id));

      await replaceTags(db, id, merged.tags);

      if (merged.project) {
        await db.insert(projects).values({
          postId: id,
          role: merged.project.role,
          stack: merged.project.stack,
          repoUrl: merged.project.repoUrl,
          liveUrl: merged.project.liveUrl,
          featured: merged.project.featured,
        }).onConflictDoUpdate({
          target: projects.postId,
          set: {
            role: merged.project.role,
            stack: merged.project.stack,
            repoUrl: merged.project.repoUrl,
            liveUrl: merged.project.liveUrl,
            featured: merged.project.featured,
          },
        });
      } else {
        await db.delete(projects).where(eq(projects.postId, id));
      }

      if (merged.picture) {
        await db.insert(pictures).values({
          postId: id,
          coverMediaId: merged.picture.cover.id,
          takenAt: merged.picture.takenAt,
          location: merged.picture.location,
        }).onConflictDoUpdate({
          target: pictures.postId,
          set: {
            coverMediaId: merged.picture.cover.id,
            takenAt: merged.picture.takenAt,
            location: merged.picture.location,
          },
        });
        await replacePhotos(db, id, merged.picture.photos);
      } else {
        await db.delete(pictures).where(eq(pictures.postId, id));
      }

      return merged;
    },

    async deletePost(id) {
      const db = getDb();
      // FK cascades remove projects, pictures, picture_photos, post_tags and comments.
      await db.delete(posts).where(eq(posts.id, id));
    },

    async listMedia() {
      const db = getDb();
      const rows = await db.select().from(media);
      return rows.map(toMedia);
    },

    async createMedia(input) {
      const db = getDb();
      const id = crypto.randomUUID();
      await db.insert(media).values({
        id,
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        width: input.width,
        height: input.height,
        alt: input.alt,
      });
      return {
        id,
        storageKey: input.storageKey,
        url: input.storageKey,
        mimeType: input.mimeType,
        width: input.width,
        height: input.height,
        alt: input.alt,
      };
    },

    async deleteMedia(id) {
      const db = getDb();
      // Null out post covers.
      await db.update(posts).set({ coverMediaId: null }).where(eq(posts.coverMediaId, id));
      // Remove from albums.
      await db.delete(picturePhotos).where(eq(picturePhotos.mediaId, id));
      // Fix album covers that pointed at this media.
      const affected = await db.select().from(pictures).where(eq(pictures.coverMediaId, id));
      for (const album of affected) {
        const [first] = await db.select().from(picturePhotos)
          .where(eq(picturePhotos.picturePostId, album.postId))
          .orderBy(asc(picturePhotos.position))
          .limit(1);
        if (first) {
          await db.update(pictures).set({ coverMediaId: first.mediaId }).where(eq(pictures.postId, album.postId));
        } else {
          await db.delete(pictures).where(eq(pictures.postId, album.postId));
        }
      }
      await db.delete(media).where(eq(media.id, id));
    },
  };
}
