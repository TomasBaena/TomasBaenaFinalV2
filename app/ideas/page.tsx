import Link from "next/link";
import { Suspense } from "react";
import { getStore } from "@/lib/content";

export default function IdeasPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading notes…</p>}>
        <IdeaList />
      </Suspense>
    </main>
  );
}

async function IdeaList() {
  const store = await getStore();
  const ideas = await store.listPosts({ kind: "idea", status: "published" });

  if (ideas.length === 0) {
    return <p className="text-neutral-500">Nothing published yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-6">
      {ideas.map((post) => (
        <li key={post.id} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-6">
            <Link href={`/ideas/${post.slug}`} className="text-lg font-medium hover:underline">
              {post.title}
            </Link>
            <time className="shrink-0 text-sm text-neutral-500" dateTime={post.publishedAt ?? undefined}>
              {post.publishedAt?.slice(0, 10)}
            </time>
          </div>
          <p className="text-neutral-600 dark:text-neutral-400">{post.summary}</p>
        </li>
      ))}
    </ul>
  );
}
