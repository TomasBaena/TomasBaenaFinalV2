import Link from "next/link";
import type { Media, Post } from "@/lib/content/types";
import { buttonClass, inputClass, selectClass } from "@/lib/ui";

export function PictureForm({
  action,
  post,
  media,
}: {
  action: (formData: FormData) => void | Promise<void>;
  post?: Post;
  media: Media[];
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
        <span className="text-neutral-500">Cover</span>
        <select
          name="coverMediaId"
          required
          defaultValue={post?.picture?.cover.id ?? ""}
          className={selectClass}
        >
          <option value="" disabled>
            Choose a cover
          </option>
          {media.map((item) => (
            <option key={item.id} value={item.id}>
              {item.alt || item.storageKey}
            </option>
          ))}
        </select>
        <span className="text-xs text-neutral-500">
          No uploads yet — add images on the <Link href="/admin/media" className="underline">Media</Link> page.
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Taken on</span>
          <input
            type="date"
            name="takenAt"
            defaultValue={post?.picture?.takenAt?.slice(0, 10) ?? ""}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">Location</span>
          <input name="location" defaultValue={post?.picture?.location ?? ""} className={inputClass} />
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
        <Link href="/admin/photos" className="text-sm text-neutral-500 hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
