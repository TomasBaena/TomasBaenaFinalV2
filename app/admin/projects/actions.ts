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

function parseProject(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const status = String(formData.get("status") ?? "draft") as PostStatus;

  return {
    title,
    slug: rawSlug ? toSlug(rawSlug) : toSlug(title),
    summary: String(formData.get("summary") ?? "").trim(),
    body: String(formData.get("body") ?? ""),
    status,
    tags: list(formData.get("tags")),
    project: {
      role: String(formData.get("role") ?? "").trim() || null,
      stack: list(formData.get("stack")),
      repoUrl: String(formData.get("repoUrl") ?? "").trim() || null,
      liveUrl: String(formData.get("liveUrl") ?? "").trim() || null,
      featured: formData.get("featured") === "on",
    },
  };
}

export async function createProject(formData: FormData): Promise<void> {
  await requireOwner();
  const input = parseProject(formData);
  if (!input.title || !input.slug) throw new Error("Title is required to create a project.");

  const post = await (await getStore()).createPost({ ...input, kind: "project", layout: null });
  redirect(`/admin/projects/${post.id}`);
}

export async function updateProject(id: string, formData: FormData): Promise<void> {
  await requireOwner();
  const input = parseProject(formData);
  if (!input.title || !input.slug) throw new Error("Title is required.");

  await (await getStore()).updatePost(id, input);
  redirect(`/admin/projects/${id}`);
}

export async function deleteProject(id: string, _formData: FormData): Promise<void> {
  await requireOwner();
  await (await getStore()).deletePost(id);
  redirect("/admin/projects");
}
