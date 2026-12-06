import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getStore } from "@/lib/content";

export const metadata: Metadata = {
  title: "Pictures",
  description: "Photographs and visual notes.",
};

export default function PicturesPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Pictures</h1>
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading pictures…</p>}>
        <Gallery />
      </Suspense>
    </main>
  );
}

async function Gallery() {
  const pictures = await (await getStore()).listPosts({ kind: "picture", status: "published" });

  if (pictures.length === 0) {
    return <p className="text-neutral-500">Nothing here yet.</p>;
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {pictures.map((post) =>
        post.picture ? (
          <li key={post.id} className="flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land */}
            <img
              src={post.picture.media.url}
              alt={post.picture.media.alt}
              width={post.picture.media.width}
              height={post.picture.media.height}
              className="w-full rounded object-cover"
            />
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span>{post.title}</span>
              <span className="text-neutral-500">
                {[post.picture.location, post.picture.takenAt?.slice(0, 10)].filter(Boolean).join(" · ")}
              </span>
            </div>
          </li>
        ) : null,
      )}
      {pictures.length === 0 && (
        <li className="text-neutral-500">
          <Link href="/" className="underline">
            Back home
          </Link>
        </li>
      )}
    </ul>
  );
}
