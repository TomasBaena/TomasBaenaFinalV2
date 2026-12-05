import { getStore } from "@/lib/content";
import { createPicture } from "../actions";
import { PictureForm } from "../picture-form";

export default async function NewPicturePage() {
  const media = await getStore().then((store) => store.listMedia());

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">New picture</h1>
      <PictureForm action={createPicture} media={media} />
    </section>
  );
}
