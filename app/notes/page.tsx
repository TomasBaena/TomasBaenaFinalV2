import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getStore } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Notes",
  description: "Short thoughts, links, and half-finished ideas.",
};

export default function IdeasPage() {
  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-2xl flex-col gap-14 px-6 py-24">
        <nav className="flex items-center gap-2 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-neutral-200">
            Home
          </Link>
          <span>/</span>
          <span className="text-neutral-300">Notes</span>
        </nav>

        <header className="flex flex-col gap-4">
          <h1 className="font-serif text-5xl leading-none tracking-tight">Notes</h1>
          <p className="max-w-md text-neutral-400">
            Short thoughts, links, and half-finished ideas — kept in one place.
          </p>
        </header>

        <Suspense fallback={<p className="text-sm text-neutral-500">Loading notes…</p>}>
          <IdeaList />
        </Suspense>
      </div>
    </main>
  );
}

async function IdeaList() {
  const store = await getStore();
  const ideas = await store.listPosts({ kind: "note", status: "published" });

  if (ideas.length === 0) {
    return (
      <p className="rounded-xl border border-neutral-800 px-5 py-12 text-center text-sm text-neutral-500">
        Nothing published yet.
      </p>
    );
  }

  return (
    <ol className="flex flex-col">
      {ideas.map((post) => (
        <li key={post.id}>
          <Link
            href={`/notes/${post.slug}`}
            className="group flex flex-col gap-3 border-b border-neutral-900 py-8 transition-colors hover:border-violet-500/40"
          >
            <div className="flex items-baseline justify-between gap-6">
              <h2 className="font-serif text-2xl leading-snug tracking-tight transition-colors group-hover:text-violet-200">
                {post.title}
              </h2>
              <time
                className="shrink-0 text-xs text-neutral-500"
                dateTime={post.publishedAt ?? undefined}
              >
                {formatDate(post.publishedAt)}
              </time>
            </div>

            {post.summary && (
              <p className="max-w-xl text-sm leading-relaxed text-neutral-400">{post.summary}</p>
            )}

            {post.tags.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full border border-neutral-800 px-2.5 py-0.5 text-xs text-neutral-400"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}
