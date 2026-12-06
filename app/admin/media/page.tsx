import { getStore } from "@/lib/content";
import { buttonClass, inputClass } from "@/lib/ui";
import { addMediaFromUrl, deleteMedia } from "./actions";

export default async function MediaPage() {
  const media = await getStore().then((store) => store.listMedia());

  return (
    <section className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold tracking-tight">Media</h1>

      <ul className="grid gap-4 sm:grid-cols-3">
        {media.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 rounded border border-neutral-200 p-3 text-sm dark:border-neutral-800">
            {/* eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land */}
            <img
              src={item.url}
              alt={item.alt}
              width={item.width}
              height={item.height}
              className="h-32 w-full rounded object-cover"
            />
            <span className="truncate font-medium">{item.alt || item.storageKey}</span>
            <span className="text-neutral-500">
              {item.width}×{item.height} · {item.mimeType}
            </span>
            <form action={deleteMedia.bind(null, item.id)}>
              <button type="submit" className="text-xs text-red-600 hover:underline dark:text-red-400">
                Delete
              </button>
            </form>
          </li>
        ))}
      </ul>

      <form action={addMediaFromUrl} className="flex max-w-2xl flex-col gap-4 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <h2 className="text-sm font-medium">Add an image by URL</h2>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">URL</span>
          <input name="url" required placeholder="/placeholder.svg" className={inputClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">Width</span>
            <input name="width" type="number" min="1" defaultValue={1200} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">Height</span>
            <input name="height" type="number" min="1" defaultValue={800} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">Alt text</span>
            <input name="alt" className={inputClass} />
          </label>
        </div>
        <button type="submit" className={`${buttonClass} self-start`}>
          Add image
        </button>
        <p className="text-xs text-neutral-500">
          Uploads replace this form once R2 credentials exist; the media table already stores
          what an upload will produce (key, mime, dimensions, alt).
        </p>
      </form>
    </section>
  );
}
