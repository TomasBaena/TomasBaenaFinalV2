import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStore } from "@/lib/content";
import { Markdown } from "@/components/markdown";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "note" || post.status !== "published") {
    return { title: "Not found" };
  }

  const description = post.summary || "A note.";

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      tags: post.tags,
    },
  };
}

export default function IdeaPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-6 py-24">
        <Suspense fallback={<p className="text-sm text-neutral-500">Loading note…</p>}>
          <IdeaDetail params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function IdeaDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "note" || post.status !== "published") notFound();

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-5">
        <nav className="flex items-center gap-2 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-neutral-200">
            Home
          </Link>
          <span>/</span>
          <Link href="/notes" className="transition-colors hover:text-neutral-200">
            Notes
          </Link>
        </nav>
        <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-500">
          <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
          {post.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-neutral-800 px-2.5 py-0.5 text-xs">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {post.summary && (
        <p className="font-serif text-lg italic leading-relaxed text-neutral-400">{post.summary}</p>
      )}

      <div className="border-t border-neutral-900 pt-8">
        <Markdown>{post.body}</Markdown>
      </div>
    </article>
  );
}
