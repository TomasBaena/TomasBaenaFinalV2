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

function list(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNote(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();

  return {
    title,
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    summary: String(formData.get("summary") ?? "").trim(),
    body: String(formData.get("body") ?? ""),
    status: String(formData.get("status") ?? "draft") as PostStatus,
    tags: list(formData.get("tags")),
  };
}

export async function createNote(formData: FormData): Promise<void> {
  await requireOwner();
  const input = parseNote(formData);
  if (!input.title || !input.slug) throw new Error("Title is required to create a note.");

  const post = await (await getStore()).createPost({ ...input, kind: "note", layout: null });
  redirect(`/admin/notes/${post.id}`);
}

export async function updateNote(id: string, formData: FormData): Promise<void> {
  await requireOwner();
  const input = parseNote(formData);
  if (!input.title || !input.slug) throw new Error("Title is required.");

  await (await getStore()).updatePost(id, input);
  redirect(`/admin/notes/${id}`);
}

export async function deleteNote(id: string, _formData: FormData): Promise<void> {
  await requireOwner();
  await (await getStore()).deletePost(id);
  redirect("/admin/notes");
}
