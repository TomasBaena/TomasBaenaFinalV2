export type PostKind = "project" | "note" | "picture";
export type PostStatus = "draft" | "published";

export interface Media {
  id: string;
  storageKey: string;
  url: string;
  mimeType: string;
  width: number;
  height: number;
  alt: string;
}

export interface ProjectMeta {
  role: string | null;
  stack: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
}

export interface PictureMeta {
  takenAt: string | null;
  location: string | null;
  /** Cover shown on the album card. */
  cover: Media;
  /** Photos in the album, in display order. */
  photos: Media[];
}

/**
 * Read model. Intentionally denormalised for the UI: joins live in the store,
 * not in components. The database tables underneath stay relational.
 */
export interface Post {
  id: string;
  kind: PostKind;
  slug: string;
  title: string;
  summary: string;
  /** Markdown. Rendered in M4. */
  body: string;
  /** null = default template, otherwise a key in the code layout registry. */
  layout: string | null;
  status: PostStatus;
  publishedAt: string | null;
  updatedAt: string;
  tags: string[];
  cover: Media | null;
  project?: ProjectMeta;
  picture?: PictureMeta;
}

export interface PostInput {
  kind: PostKind;
  slug: string;
  title: string;
  summary?: string;
  body?: string;
  layout?: string | null;
  status?: PostStatus;
  tags?: string[];
  cover?: Media | null;
  project?: ProjectMeta;
  picture?: PictureMeta;
}
