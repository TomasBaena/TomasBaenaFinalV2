import { createNote } from "../actions";
import { NoteForm } from "../note-form";

export default function NewNotePage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">New note</h1>
      <NoteForm action={createNote} />
    </section>
  );
}
