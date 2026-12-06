import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStore } from "@/lib/content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "project" || post.status !== "published") {
    return { title: "Not found" };
  }

  const description = post.summary || "A project.";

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

export default function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading project…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </main>
  );
}

/**
 * Streamed so the shell is prerendered. Consequence, documented by Next: a miss
 * returns 200 with the not-found UI plus <meta name="robots" content="noindex">.
 * A real 404 status requires a slug check in proxy.ts before streaming (M5).
 */
async function ProjectDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "project" || post.status !== "published") notFound();

  return (
    <>
      <header className="flex flex-col gap-3">
        <Link href="/projects" className="text-sm text-neutral-500 hover:underline">
          ← All projects
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
        <p className="text-lg text-neutral-600 dark:text-neutral-400">{post.summary}</p>
      </header>

      {post.project && (
        <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          {post.project.role && (
            <>
              <dt className="text-neutral-500">Role</dt>
              <dd>{post.project.role}</dd>
            </>
          )}
          <dt className="text-neutral-500">Stack</dt>
          <dd>{post.project.stack.join(", ")}</dd>
          {post.project.liveUrl && (
            <>
              <dt className="text-neutral-500">Live</dt>
              <dd>
                <a className="underline" href={post.project.liveUrl}>
                  {post.project.liveUrl}
                </a>
              </dd>
            </>
          )}
          {post.project.repoUrl && (
            <>
              <dt className="text-neutral-500">Repo</dt>
              <dd>
                <a className="underline" href={post.project.repoUrl}>
                  {post.project.repoUrl}
                </a>
              </dd>
            </>
          )}
        </dl>
      )}

      <article className="whitespace-pre-wrap leading-relaxed text-neutral-800 dark:text-neutral-200">
        {post.body}
      </article>
    </>
  );
}
