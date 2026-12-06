import Link from "next/link";
import { getStore } from "@/lib/content";

export default async function AdminDashboard() {
  const store = await getStore();
  const [projects, notes, pictures, media] = await Promise.all([
    store.listPosts({ kind: "project" }),
    store.listPosts({ kind: "note" }),
    store.listPosts({ kind: "picture" }),
    store.listMedia(),
  ]);

  const rows = [
    {
      label: "Projects",
      total: projects.length,
      published: projects.filter((post) => post.status === "published").length,
    },
    {
      label: "Notes",
      total: notes.length,
      published: notes.filter((post) => post.status === "published").length,
    },
    {
      label: "Pictures",
      total: pictures.length,
      published: pictures.filter((post) => post.status === "published").length,
    },
  ];

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>

      <dl className="grid gap-3 sm:grid-cols-3">
        {rows.map((row) => (
          <div key={row.label} className="rounded border border-neutral-200 p-4 dark:border-neutral-800">
            <dt className="text-sm text-neutral-500">{row.label}</dt>
            <dd className="text-2xl font-semibold">
              {row.published}
              <span className="text-base font-normal text-neutral-500"> / {row.total} published</span>
            </dd>
          </div>
        ))}
        <div className="rounded border border-neutral-200 p-4 dark:border-neutral-800">
          <dt className="text-sm text-neutral-500">Media</dt>
          <dd className="text-2xl font-semibold">{media.length}</dd>
        </div>
      </dl>

      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Content is stored in <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">.data/content.json</code>{" "}
        while the schema is unsettled. Nothing here touches Postgres yet.
      </p>

      <Link href="/admin/projects" className="text-sm underline">
        Manage projects →
      </Link>
    </section>
  );
}
