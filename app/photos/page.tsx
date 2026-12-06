import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getStore } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Photos",
  description: "Photographs and visual notes.",
};

export default function PhotosPage() {
  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-4xl flex-col gap-14 px-6 py-24">
        <nav className="flex items-center gap-2 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-neutral-200">
            Home
          </Link>
          <span>/</span>
          <span className="text-neutral-300">Photos</span>
        </nav>

        <header className="flex flex-col gap-4">
          <h1 className="font-serif text-5xl leading-none tracking-tight">Photos</h1>
        </header>

        <Suspense fallback={<p className="text-sm text-neutral-500">Loading albums…</p>}>
          <Gallery />
        </Suspense>
      </div>
    </main>
  );
}

async function Gallery() {
  const albums = await (await getStore()).listPosts({ kind: "picture", status: "published" });

  if (albums.length === 0) {
    return (
      <p className="rounded-xl border border-neutral-800 px-5 py-12 text-center text-sm text-neutral-500">
        No albums yet.
      </p>
    );
  }

  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2">
      {albums.map((post) =>
        post.picture ? (
          <li key={post.id}>
            <Link href={`/photos/${post.slug}`} className="group relative block">
              {/* Stacked photo layers behind the cover */}
              <div className="absolute -inset-1 -rotate-3 rounded-xl border border-neutral-800 bg-neutral-900/60" />
              <div className="absolute -inset-1 rotate-2 rounded-xl border border-neutral-800 bg-neutral-900/60" />

              <div className="relative overflow-hidden rounded-lg border border-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land */}
                <img
                  src={post.picture.cover.url}
                  alt={post.picture.cover.alt}
                  width={post.picture.cover.width}
                  height={post.picture.cover.height}
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h2 className="font-serif text-lg leading-tight text-white">{post.title}</h2>
                  <p className="mt-1 text-xs text-neutral-300">
                    {[post.picture.location, formatDate(post.picture.takenAt)].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>

              <span className="absolute right-3 top-3 rounded-full border border-white/10 bg-neutral-950/80 px-2.5 py-0.5 text-xs text-neutral-200 backdrop-blur">
                {post.picture.photos.length} {post.picture.photos.length === 1 ? "photo" : "photos"}
              </span>

              <span className="absolute left-3 top-3 text-xs font-medium text-violet-200 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                View album →
              </span>
            </Link>
          </li>
        ) : null,
      )}
    </ul>
  );
}
