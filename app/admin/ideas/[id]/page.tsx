import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/content";
import { deleteIdea, updateIdea } from "../actions";
import { IdeaForm } from "../idea-form";

export default async function EditIdeaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await (await getStore()).getPostById(id);

  if (!post || post.kind !== "idea") notFound();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Edit idea</h1>
        <Link href={`/ideas/${post.slug}`} className="text-sm text-neutral-500 hover:underline">
          View on site →
        </Link>
      </div>

      <IdeaForm action={updateIdea.bind(null, post.id)} post={post} />

      <form action={deleteIdea.bind(null, post.id)} className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
        <button type="submit" className="text-sm text-red-600 hover:underline dark:text-red-400">
          Delete this idea
        </button>
      </form>
    </section>
  );
}
