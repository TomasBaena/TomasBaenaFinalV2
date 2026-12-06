import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/content";
import { updatePicture } from "../actions";
import { DeleteAlbumButton } from "../delete-album-button";
import { PictureForm } from "../picture-form";
import { PhotoSorter } from "../photo-sorter";

export default async function EditPicturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await getStore();
  const [post, media] = await Promise.all([store.getPostById(id), store.listMedia()]);

  if (!post || post.kind !== "picture" || !post.picture) notFound();
  const { picture } = post;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Edit album</h1>
        <Link href={`/photos/${post.slug}`} className="text-sm text-neutral-500 hover:underline">
          View album →
        </Link>
      </div>

      <PictureForm action={updatePicture.bind(null, post.id)} post={post} media={media} />

      <section className="flex flex-col gap-4 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <h2 className="text-sm font-medium">Manage photos</h2>
        <PhotoSorter
          postId={post.id}
          photos={picture.photos}
          coverId={picture.cover.id}
          allMedia={media}
        />
      </section>

      <DeleteAlbumButton id={post.id} />
    </section>
  );
}
