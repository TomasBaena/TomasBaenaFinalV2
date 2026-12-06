import Link from "next/link";
import type { Post } from "@/lib/content/types";
import { buttonClass, inputClass, selectClass } from "@/lib/ui";

export function NoteForm({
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
        <textarea name="body" rows={14} defaultValue={post?.body} className={`${inputClass} font-mono`} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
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

      <div className="flex items-center gap-3">
        <button type="submit" className={buttonClass}>
          Save
        </button>
        <Link href="/admin/notes" className="text-sm text-neutral-500 hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
