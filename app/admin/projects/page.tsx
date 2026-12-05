import Link from "next/link";
import { getStore } from "@/lib/content";

export default async function AdminProjectsPage() {
  const posts = await getStore().then((store) => store.listPosts({ kind: "project" }));

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <Link
          href="/admin/projects/new"
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900"
        >
          New project
        </Link>
      </div>

      {posts.length === 0 ? (
        <p className="text-neutral-500">No projects yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-500">
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th className="py-2 pr-6 font-medium">Title</th>
              <th className="py-2 pr-6 font-medium">Slug</th>
              <th className="py-2 pr-6 font-medium">Status</th>
              <th className="py-2 pr-6 font-medium">Featured</th>
              <th className="py-2 pr-6 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id} className="border-b border-neutral-100 dark:border-neutral-900">
                <td className="py-2 pr-6">
                  <Link
                    href={`/admin/projects/${post.id}`}
                    className="block max-w-[18rem] truncate hover:underline"
                  >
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
                <td className="py-2 pr-6">{post.project?.featured ? "yes" : "—"}</td>
                <td className="py-2 pr-6 text-neutral-500">{post.updatedAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
