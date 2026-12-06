import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStore } from "@/lib/content";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "picture" || post.status !== "published") {
    return { title: "Not found" };
  }

  const description = post.summary || "A photo album.";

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

export default function PicturePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-24">
        <Suspense fallback={<p className="text-sm text-neutral-500">Loading album…</p>}>
          <AlbumDetail params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function AlbumDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await (await getStore()).getPostBySlug(slug);

  if (!post || post.kind !== "picture" || post.status !== "published") notFound();

  return (
    <article className="flex flex-col gap-8">
      <nav className="flex items-center gap-2 text-sm text-neutral-500">
        <Link href="/" className="transition-colors hover:text-neutral-200">
          Home
        </Link>
        <span>/</span>
        <Link href="/photos" className="transition-colors hover:text-neutral-200">
          Photos
        </Link>
      </nav>

      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
        {post.picture && (
          <p className="text-sm text-neutral-500">
            {[post.picture.location, formatDate(post.picture.takenAt)].filter(Boolean).join(" · ")}
          </p>
        )}
      </header>

      {post.picture && (
        <div className="grid gap-6 sm:grid-cols-2">
          {post.picture.photos.map((photo) => (
            // eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land
            <img
              key={photo.id}
              src={photo.url}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              className="w-full rounded-lg border border-neutral-900"
            />
          ))}
        </div>
      )}
    </article>
  );
}
