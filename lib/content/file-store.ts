import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { seedMedia, seedPosts } from "./fixtures";
import type { ContentStore, ListPostsOptions } from "./store";
import type { Media, Post, PostInput } from "./types";

const FILE = path.join(process.cwd(), ".data", "content.json");

interface Snapshot {
  posts: Post[];
  media: Media[];
}

async function read(): Promise<Snapshot> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Snapshot;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const seeded: Snapshot = { posts: seedPosts, media: seedMedia };
    await write(seeded);
    return seeded;
  }
}

async function write(snapshot: Snapshot): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(snapshot, null, 2));
  await fs.rename(tmp, FILE);
}

function matches(post: Post, { kind, status, tag }: ListPostsOptions): boolean {
  if (kind && post.kind !== kind) return false;
  if (status && post.status !== status) return false;
  if (tag && !post.tags.includes(tag)) return false;
  return true;
}

/** Development-only persistence: one JSON file, no database, no migrations. */
export async function createFileStore(): Promise<ContentStore> {
  let tail: Promise<unknown> = Promise.resolve();

  function exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = tail.then(fn, fn);
    tail = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  return {
    async listPosts(options = {}) {
      const { posts } = await read();
      return posts
        .filter((post) => matches(post, options))
        .sort((a, b) =>
          (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt),
        );
    },

    async getPostBySlug(slug) {
      const { posts } = await read();
      return posts.find((post) => post.slug === slug) ?? null;
    },

    async getPostById(id) {
      const { posts } = await read();
      return posts.find((post) => post.id === id) ?? null;
    },

    createPost(input: PostInput) {
      return exclusive(async () => {
        const snapshot = await read();
        if (snapshot.posts.some((post) => post.slug === input.slug)) {
          throw new Error(`A post with slug "${input.slug}" already exists.`);
        }
        const now = new Date().toISOString();
        const post: Post = {
          ...input,
          id: randomUUID(),
          summary: input.summary ?? "",
          body: input.body ?? "",
          layout: input.layout ?? null,
          status: input.status ?? "draft",
          tags: input.tags ?? [],
          cover: input.cover ?? null,
          publishedAt: input.status === "published" ? now : null,
          updatedAt: now,
        };
        snapshot.posts.push(post);
        await write(snapshot);
        return post;
      });
    },

    updatePost(id, patch) {
      return exclusive(async () => {
        const snapshot = await read();
        const index = snapshot.posts.findIndex((post) => post.id === id);
        if (index === -1) throw new Error(`No post with id "${id}".`);
        const current = snapshot.posts[index];
        const status = patch.status ?? current.status;
        const updated: Post = {
          ...current,
          ...patch,
          status,
          publishedAt:
            current.publishedAt ?? (status === "published" ? new Date().toISOString() : null),
          updatedAt: new Date().toISOString(),
        };
        snapshot.posts[index] = updated;
        await write(snapshot);
        return updated;
      });
    },

    deletePost(id) {
      return exclusive(async () => {
        const snapshot = await read();
        snapshot.posts = snapshot.posts.filter((post) => post.id !== id);
        await write(snapshot);
      });
    },

    async listMedia() {
      const { media } = await read();
      return media;
    },

    createMedia(input) {
      return exclusive(async () => {
        const snapshot = await read();
        const media: Media = { ...input, id: randomUUID() };
        snapshot.media.push(media);
        await write(snapshot);
        return media;
      });
    },

    deleteMedia(id) {
      return exclusive(async () => {
        const snapshot = await read();
        snapshot.media = snapshot.media.filter((item) => item.id !== id);

        // Scrub references embedded in posts so albums stay consistent.
        for (const post of snapshot.posts) {
          if (post.cover?.id === id) post.cover = null;
          if (post.picture) {
            post.picture.photos = post.picture.photos.filter((photo) => photo.id !== id);
            if (post.picture.cover.id === id) {
              if (post.picture.photos[0]) {
                post.picture.cover = post.picture.photos[0];
              } else {
                post.picture = undefined;
              }
            }
          }
        }

        await write(snapshot);
      });
    },
  };
}
