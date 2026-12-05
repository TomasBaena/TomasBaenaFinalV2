import Link from "next/link";
import { getStore } from "@/lib/content";
import { buttonClass } from "@/lib/ui";

export default async function AdminPicturesPage() {
  const store = await getStore();
  const posts = await store.listPosts({ kind: "picture" });

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Pictures</h1>
        <Link href="/admin/pictures/new" className={buttonClass}>
          New picture
        </Link>
      </div>

      {posts.length === 0 ? (
        <p className="text-neutral-500">No pictures yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <li key={post.id} className="flex gap-3 rounded border border-neutral-200 p-3 dark:border-neutral-800">
              {post.picture && (
                // eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land
                <img
                  src={post.picture.media.url}
                  alt={post.picture.media.alt}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded object-cover"
                />
              )}
              <div className="flex min-w-0 flex-col gap-1 text-sm">
                <Link href={`/admin/pictures/${post.id}`} className="truncate font-medium hover:underline">
                  {post.title}
                </Link>
                <span className="text-neutral-500">{post.picture?.location ?? "No location"}</span>
                <span className="text-neutral-500">
                  {post.status} · {post.picture?.takenAt?.slice(0, 10) ?? "no date"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
