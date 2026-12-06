import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getStore } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description: "Things I've built.",
};

export default function ProjectsPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading work…</p>}>
        <ProjectList />
      </Suspense>
    </main>
  );
}

async function ProjectList() {
  const store = await getStore();
  const projects = await store.listPosts({ kind: "project", status: "published" });

  if (projects.length === 0) {
    return <p className="text-neutral-500">Nothing published yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-8">
      {projects.map((post) => (
        <li key={post.id} className="flex flex-col gap-1">
          <Link href={`/projects/${post.slug}`} className="text-lg font-medium hover:underline">
            {post.title}
          </Link>
          <p className="text-neutral-600 dark:text-neutral-400">{post.summary}</p>
          {post.tags.length > 0 && (
            <p className="text-sm text-neutral-500">{post.tags.join(" · ")}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
