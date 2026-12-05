"use server";

import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/session";
import { getStore } from "@/lib/content";
import type { PostStatus } from "@/lib/content/types";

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

async function parsePicture(formData: FormData) {
  const store = await getStore();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const mediaId = String(formData.get("mediaId") ?? "").trim();

  const media = (await store.listMedia()).find((item) => item.id === mediaId);
  if (!media) throw new Error("Choose an image for this picture.");

  return {
    title,
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    summary: "",
    body: "",
    status: String(formData.get("status") ?? "draft") as PostStatus,
    tags: [],
    layout: null,
    picture: {
      media,
      takenAt: dateOnly(formData.get("takenAt")),
      location: String(formData.get("location") ?? "").trim() || null,
    },
  };
}

export async function createPicture(formData: FormData): Promise<void> {
  await requireOwner();
  const input = await parsePicture(formData);
  if (!input.title || !input.slug) throw new Error("Title is required to create a picture.");

  const post = await (await getStore()).createPost({ ...input, kind: "picture" });
  redirect(`/admin/pictures/${post.id}`);
}

export async function updatePicture(id: string, formData: FormData): Promise<void> {
  await requireOwner();
  const input = await parsePicture(formData);
  if (!input.title || !input.slug) throw new Error("Title is required.");

  await (await getStore()).updatePost(id, input);
  redirect(`/admin/pictures/${id}`);
}

export async function deletePicture(id: string, _formData: FormData): Promise<void> {
  await requireOwner();
  await (await getStore()).deletePost(id);
  redirect("/admin/pictures");
}
