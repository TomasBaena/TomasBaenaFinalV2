"use client";

import { deletePicture } from "./actions";

export function DeleteAlbumButton({ id }: { id: string }) {
  return (
    <form
      action={deletePicture.bind(null, id)}
      onSubmit={(event) => {
        if (!window.confirm("Delete this album? This can't be undone.")) {
          event.preventDefault();
        }
      }}
      className="border-t border-neutral-200 pt-5 dark:border-neutral-800"
    >
      <button type="submit" className="text-sm text-red-600 hover:underline dark:text-red-400">
        Delete this album
      </button>
    </form>
  );
}
