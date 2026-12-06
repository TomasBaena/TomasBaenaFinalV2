import Link from "next/link";
import type { Post } from "@/lib/content/types";

const inputClass =
  "rounded border border-neutral-300 bg-transparent px-3 py-1.5 text-sm dark:border-neutral-700";

const selectClass =
  "rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

export function ProjectForm({
  action,
  post,
}: {
  action: (formData: FormData) => void | Promise<void>;
  post?: Post;
}) {
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Title</span>
          <input name="title" required defaultValue={post?.title} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Slug (blank = from title)</span>
          <input name="slug" defaultValue={post?.slug} className={inputClass} />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-neutral-500">Summary</span>
        <input name="summary" defaultValue={post?.summary} className={inputClass} />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-neutral-500">Body (Markdown)</span>
        <textarea name="body" rows={16} defaultValue={post?.body} className={`${inputClass} font-mono`} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Role</span>
          <input name="role" defaultValue={post?.project?.role ?? ""} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Stack (comma separated)</span>
          <input name="stack" defaultValue={post?.project?.stack.join(", ")} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Repo URL</span>
          <input name="repoUrl" defaultValue={post?.project?.repoUrl ?? ""} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Live URL</span>
          <input name="liveUrl" defaultValue={post?.project?.liveUrl ?? ""} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Tags (comma separated)</span>
          <input name="tags" defaultValue={post?.tags.join(", ")} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Status</span>
          <select name="status" defaultValue={post?.status ?? "draft"} className={selectClass}>
            <option value="draft">draft</option>
            <option value="published">published</option>
          </select>
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="featured" defaultChecked={post?.project?.featured} />
        <span>Featured on the home page</span>
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900"
        >
          Save
        </button>
        <Link href="/admin/projects" className="text-sm text-neutral-500 hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
