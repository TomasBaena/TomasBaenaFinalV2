import type { Media, Post, PostInput, PostKind, PostStatus } from "./types";

export interface ListPostsOptions {
  kind?: PostKind;
  status?: PostStatus;
  tag?: string;
}

/**
 * Use-case shaped, not table shaped. Everything the UI and admin need goes through
 * this, so the file-backed mock and the Drizzle implementation are interchangeable.
 */
export interface ContentStore {
  listPosts(options?: ListPostsOptions): Promise<Post[]>;
  getPostBySlug(slug: string): Promise<Post | null>;
  getPostById(id: string): Promise<Post | null>;
  createPost(input: PostInput): Promise<Post>;
  updatePost(id: string, patch: Partial<PostInput>): Promise<Post>;
  deletePost(id: string): Promise<void>;
  listMedia(): Promise<Media[]>;
  createMedia(input: Omit<Media, "id">): Promise<Media>;
  deleteMedia(id: string): Promise<void>;
}
