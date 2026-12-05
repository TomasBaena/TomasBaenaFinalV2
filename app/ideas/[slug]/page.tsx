import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStore } from "@/lib/content";

export default function IdeaPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading note…</p>}>
        <IdeaDetail params={params} />
      </Suspense>
    </main>
  );
}

/**
 * Streamed so the shell is prerendered. Consequence, documented by Next: a miss
 * returns 200 with the not-found UI plus <meta name="robots" content="noindex">.
 * A real 404 status requires a slug check in proxy.ts before streaming (M5).
 */
async function IdeaDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "idea" || post.status !== "published") notFound();

  return (
    <>
      <header className="flex flex-col gap-3">
        <Link href="/ideas" className="text-sm text-neutral-500 hover:underline">
          ← All notes
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{post.title}</h1>
        <time className="text-sm text-neutral-500" dateTime={post.publishedAt ?? undefined}>
          {post.publishedAt?.slice(0, 10)}
        </time>
      </header>
      <article className="whitespace-pre-wrap leading-relaxed text-neutral-800 dark:text-neutral-200">
        {post.body}
      </article>
    </>
  );
}
