"use server";

import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/session";
import { getStore } from "@/lib/content";
import type { Media, PostStatus } from "@/lib/content/types";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function dateOnly(value: FormDataEntryValue | null): string | null {
  const raw = String(value ?? "").trim();
  return raw ? `${raw}T00:00:00.000Z` : null;
}

async function parseAlbumFields(formData: FormData) {
  const store = await getStore();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const coverMediaId = String(formData.get("coverMediaId") ?? "").trim();

  const cover = (await store.listMedia()).find((item) => item.id === coverMediaId);
  if (!cover) throw new Error("Choose a cover image for this album.");

  return {
    title,
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    status: String(formData.get("status") ?? "draft") as PostStatus,
    cover,
    takenAt: dateOnly(formData.get("takenAt")),
    location: String(formData.get("location") ?? "").trim() || null,
  };
}

export async function createPicture(formData: FormData): Promise<void> {
  await requireOwner();
  const input = await parseAlbumFields(formData);
  if (!input.title || !input.slug) throw new Error("Title is required to create an album.");

  const post = await (await getStore()).createPost({
    kind: "picture",
    slug: input.slug,
    title: input.title,
    summary: "",
    body: "",
    layout: null,
    status: input.status,
    tags: [],
    picture: {
      cover: input.cover,
      photos: [input.cover],
      takenAt: input.takenAt,
      location: input.location,
    },
  });

  redirect(`/admin/photos/${post.id}`);
}

export async function updatePicture(id: string, formData: FormData): Promise<void> {
  await requireOwner();
  const input = await parseAlbumFields(formData);
  if (!input.title || !input.slug) throw new Error("Title is required.");

  const post = await (await getStore()).getPostById(id);
  if (!post || post.kind !== "picture") throw new Error("Album not found.");

  const existingPhotos = post.picture?.photos ?? [];
  const photos = existingPhotos.some((photo) => photo.id === input.cover.id)
    ? existingPhotos
    : [input.cover, ...existingPhotos];

  await (await getStore()).updatePost(id, {
    slug: input.slug,
    title: input.title,
    status: input.status,
    picture: {
      cover: input.cover,
      photos,
      takenAt: input.takenAt,
      location: input.location,
    },
  });

  redirect(`/admin/photos/${id}`);
}

export async function deletePicture(id: string, _formData: FormData): Promise<void> {
  await requireOwner();
  await (await getStore()).deletePost(id);
  redirect("/admin/photos");
}

export async function addPhoto(id: string, mediaId: string): Promise<void> {
  await requireOwner();
  const post = await (await getStore()).getPostById(id);
  if (!post || post.kind !== "picture" || !post.picture) throw new Error("Album not found.");

  if (post.picture.photos.some((photo) => photo.id === mediaId)) return;

  const media = (await (await getStore()).listMedia()).find((item) => item.id === mediaId);
  if (!media) throw new Error("Media not found.");

  await (await getStore()).updatePost(id, {
    picture: { ...post.picture, photos: [...post.picture.photos, media] },
  });
}

export async function setCover(id: string, mediaId: string): Promise<void> {
  await requireOwner();
  const post = await (await getStore()).getPostById(id);
  if (!post || post.kind !== "picture" || !post.picture) throw new Error("Album not found.");

  const cover = post.picture.photos.find((photo) => photo.id === mediaId);
  if (!cover) throw new Error("Photo is not in this album.");

  await (await getStore()).updatePost(id, { picture: { ...post.picture, cover } });
  redirect(`/admin/photos/${id}`);
}

export async function removePhoto(id: string, mediaId: string): Promise<void> {
  await requireOwner();
  const post = await (await getStore()).getPostById(id);
  if (!post || post.kind !== "picture" || !post.picture) throw new Error("Album not found.");

  const picture = post.picture;
  if (picture.photos.length <= 1) throw new Error("An album needs at least one photo.");

  const photos = picture.photos.filter((photo) => photo.id !== mediaId);
  const cover = picture.cover.id === mediaId ? photos[0] : picture.cover;

  await (await getStore()).updatePost(id, { picture: { ...picture, photos, cover } });
  redirect(`/admin/photos/${id}`);
}

export async function reorderPhotos(id: string, orderedIds: string[]): Promise<void> {
  await requireOwner();
  const post = await (await getStore()).getPostById(id);
  if (!post || post.kind !== "picture" || !post.picture) throw new Error("Album not found.");

  const byId = new Map(post.picture.photos.map((photo) => [photo.id, photo]));
  const photos = orderedIds
    .map((mediaId) => byId.get(mediaId))
    .filter((photo): photo is Media => photo !== undefined);

  await (await getStore()).updatePost(id, { picture: { ...post.picture, photos } });
}
