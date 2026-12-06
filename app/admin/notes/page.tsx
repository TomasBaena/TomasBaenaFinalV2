import Link from "next/link";
import { getStore } from "@/lib/content";
import { buttonClass } from "@/lib/ui";

export default async function AdminIdeasPage() {
  const posts = await getStore().then((store) => store.listPosts({ kind: "note" }));

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <Link href="/admin/notes/new" className={buttonClass}>
          New note
        </Link>
      </div>

      {posts.length === 0 ? (
        <p className="text-neutral-500">No notes yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-500">
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th className="py-2 pr-6 font-medium">Title</th>
              <th className="py-2 pr-6 font-medium">Slug</th>
              <th className="py-2 pr-6 font-medium">Status</th>
              <th className="py-2 pr-6 font-medium">Published</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id} className="border-b border-neutral-100 dark:border-neutral-900">
                <td className="py-2 pr-6">
                  <Link href={`/admin/notes/${post.id}`} className="block max-w-[20rem] truncate hover:underline">
                    {post.title}
                  </Link>
                </td>
                <td className="py-2 pr-6 text-neutral-500">{post.slug}</td>
                <td className="py-2 pr-6">
                  <span
                    className={
                      post.status === "published"
                        ? "rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                        : "rounded bg-neutral-100 px-1.5 py-0.5 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                    }
                  >
                    {post.status}
                  </span>
                </td>
                <td className="py-2 pr-6 text-neutral-500">{post.publishedAt?.slice(0, 10) ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
