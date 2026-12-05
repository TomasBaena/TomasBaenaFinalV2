import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/content";
import { deletePicture, updatePicture } from "../actions";
import { PictureForm } from "../picture-form";

export default async function EditPicturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await getStore();
  const [post, media] = await Promise.all([store.getPostById(id), store.listMedia()]);

  if (!post || post.kind !== "picture") notFound();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Edit picture</h1>
        <Link href="/pictures" className="text-sm text-neutral-500 hover:underline">
          View gallery →
        </Link>
      </div>

      <PictureForm action={updatePicture.bind(null, post.id)} post={post} media={media} />

      <form action={deletePicture.bind(null, post.id)} className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
        <button type="submit" className="text-sm text-red-600 hover:underline dark:text-red-400">
          Delete this picture
        </button>
      </form>
    </section>
  );
}
