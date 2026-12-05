import { createIdea } from "../actions";
import { IdeaForm } from "../idea-form";

export default function NewIdeaPage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">New idea</h1>
      <IdeaForm action={createIdea} />
    </section>
  );
}
