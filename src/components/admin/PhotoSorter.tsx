import { useState, type DragEvent } from "react";
import type { Media } from "../../lib/content/types";

async function post(path: string, body: object): Promise<void> {
  await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function PhotoSorter({
  postId,
  photos,
  coverId: initialCoverId,
  allMedia,
}: {
  postId: string;
  photos: Media[];
  coverId: string;
  allMedia: Media[];
}) {
  const [items, setItems] = useState(photos);
  const [coverId, setCoverId] = useState(initialCoverId);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [preview, setPreview] = useState<Media | null>(null);

  const available = allMedia.filter((media) => !items.some((photo) => photo.id === media.id));

  function add(media: Media) {
    setItems((prev) => [...prev, media]);
    void post("/api/admin/photos/add-photo", { postId, mediaId: media.id });
  }

  function setCover(mediaId: string) {
    setCoverId(mediaId);
    void post("/api/admin/photos/set-cover", { postId, mediaId });
  }

  function remove(mediaId: string) {
    setItems((prev) => {
      const next = prev.filter((photo) => photo.id !== mediaId);
      if (coverId === mediaId && next[0]) setCoverId(next[0].id);
      return next;
    });
    void post("/api/admin/photos/remove-photo", { postId, mediaId });
  }

  function insertAt(from: number, insertIndex: number) {
    if (from < 0 || from === insertIndex || from + 1 === insertIndex) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    const adjusted = insertIndex > from ? insertIndex - 1 : insertIndex;
    next.splice(adjusted, 0, moved);
    setItems(next);
    void post("/api/admin/photos/reorder", { postId, orderedIds: next.map((photo) => photo.id) });
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>, index: number) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const before = event.clientY < rect.top + rect.height / 2;
    setOverIndex(before ? index : index + 1);
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((photo, index) => {
          const showTop = dragIndex !== null && overIndex === index;
          const showBottom =
            dragIndex !== null && overIndex === items.length && index === items.length - 1;

          return (
            <li
              key={photo.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => handleDragOver(event, index)}
              onDrop={() => {
                if (dragIndex !== null && overIndex !== null) insertAt(dragIndex, overIndex);
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`relative flex cursor-grab select-none items-center gap-3 rounded border border-neutral-200 p-2 active:cursor-grabbing dark:border-neutral-800 ${
                dragIndex === index ? "opacity-50" : ""
              }`}
            >
              {showTop && (
                <span className="pointer-events-none absolute inset-x-0 -top-1.5 h-1 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
              )}
              {showBottom && (
                <span className="pointer-events-none absolute inset-x-0 -bottom-1.5 h-1 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
              )}

              <span className="text-neutral-400" aria-hidden>
                ⋮⋮
              </span>
              <button type="button" onClick={() => setPreview(photo)} className="shrink-0">
                <img
                  src={photo.url}
                  alt={photo.alt}
                  draggable={false}
                  className="h-12 w-12 cursor-zoom-in rounded object-cover"
                />
              </button>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{photo.alt || photo.storageKey}</span>
                {photo.id === coverId && <span className="text-xs text-neutral-500">Cover</span>}
              </div>
              <div className="flex items-center gap-2 text-xs">
                {photo.id !== coverId && (
                  <button type="button" onClick={() => setCover(photo.id)} className="hover:underline">
                    Set cover
                  </button>
                )}
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() => remove(photo.id)}
                  className="text-red-600 hover:underline disabled:opacity-40 dark:text-red-400"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {available.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">Add photos</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {available.map((media) => (
              <li key={media.id} className="flex items-center gap-2 rounded border border-neutral-200 p-2 dark:border-neutral-800">
                <img src={media.url} alt={media.alt} className="h-10 w-10 rounded object-cover" />
                <span className="min-w-0 flex-1 truncate text-xs text-neutral-600 dark:text-neutral-400">
                  {media.alt || media.storageKey}
                </span>
                <button
                  type="button"
                  onClick={() => add(media)}
                  className="text-xs font-medium text-violet-500 hover:underline"
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" onClick={() => setPreview(null)}>
          <figure className="flex max-h-full max-w-3xl flex-col gap-3" onClick={(event) => event.stopPropagation()}>
            <img src={preview.url} alt={preview.alt} className="max-h-[80vh] w-full rounded object-contain" />
            <figcaption className="text-center text-sm text-neutral-300">{preview.alt || preview.storageKey}</figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
