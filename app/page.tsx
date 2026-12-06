import ShoeViewer from "@/components/shoe-viewer";

export default function Home() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-neutral-950">
      <section className="relative h-full w-full">
        <div className="absolute inset-0">
          <ShoeViewer />
        </div>
      </section>
    </main>
  );
}
