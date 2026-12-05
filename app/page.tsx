import Link from "next/link";
import { Suspense } from "react";
import { Portrait } from "@/components/portrait";
import { getStore } from "@/lib/content";

const links = [
  { href: "/projects", label: "Work" },
  { href: "/ideas", label: "Notes" },
  { href: "/pictures", label: "Pictures" },
  { href: "https://github.com/TomasBaena", label: "GitHub" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-20 px-6 pb-24 pt-16 sm:pt-24">
      <header className="flex flex-col items-center gap-6 text-center">
        <Portrait className="h-40 w-40 sm:h-48 sm:w-48" />
        <div className="flex flex-col items-center gap-4">
          <h1 className="font-serif text-4xl leading-none tracking-tight sm:text-5xl">Tomas Baena</h1>
          <p className="max-w-md text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
            A workshop and a notebook. Things I&apos;m building, thinking about, and looking at —
            kept in one place instead of scattered across apps.
          </p>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="text-neutral-600 hover:underline dark:text-neutral-400">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>

      <footer className="flex flex-col gap-2 border-t border-neutral-200 pt-6 text-sm text-neutral-500 dark:border-neutral-800">
        <span>
          Built with Next.js and run on Cloudflare. Words and pictures edited through a small
          admin I wrote, not a CMS.
        </span>
        <span>Tomas Baena</span>
      </footer>
    </main>
  );
}

async function HomeContent() {
  const store = await getStore();
  const [projects, ideas, pictures] = await Promise.all([
    store.listPosts({ kind: "project", status: "published" }),
    store.listPosts({ kind: "idea", status: "published" }),
    store.listPosts({ kind: "picture", status: "published" }),
  ]);

  const featured = projects.filter((post) => post.project?.featured);
  const others = projects.filter((post) => !post.project?.featured);
  const work = [...featured, ...others].slice(0, 3);
  const notes = ideas.slice(0, 3);
  const shots = pictures.slice(0, 4);

  return (
    <>
      {work.length > 0 && (
        <section className="flex flex-col gap-6">
          <SectionLabel href="/projects">Making</SectionLabel>
          <ul className="flex flex-col gap-10">
            {work.map((post) => (
              <li key={post.id}>
                <Link href={`/projects/${post.slug}`} className="group grid gap-4 sm:grid-cols-[1fr_1.4fr] sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land */}
                  <img
                    src={post.cover?.url ?? "/placeholder-1.svg"}
                    alt={post.cover?.alt ?? ""}
                    width={post.cover?.width ?? 1600}
                    height={post.cover?.height ?? 900}
                    className="aspect-[4/3] w-full rounded object-cover"
                  />
                  <div className="flex flex-col gap-2">
                    <h3 className="font-serif text-2xl group-hover:underline">{post.title}</h3>
                    <p className="text-neutral-600 dark:text-neutral-400">{post.summary}</p>
                    {post.project && post.project.stack.length > 0 && (
                      <p className="text-xs uppercase tracking-wide text-neutral-500">
                        {post.project.stack.join(" · ")}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {notes.length > 0 && (
        <section className="flex flex-col gap-6">
          <SectionLabel href="/ideas">Thinking</SectionLabel>
          <ul className="flex flex-col gap-6">
            {notes.map((post) => (
              <li key={post.id} className="flex flex-col gap-1">
                <Link href={`/ideas/${post.slug}`} className="font-medium hover:underline">
                  {post.title}
                </Link>
                <p className="text-neutral-600 dark:text-neutral-400">{post.summary}</p>
                <time className="text-xs uppercase tracking-wide text-neutral-500" dateTime={post.publishedAt ?? undefined}>
                  {post.publishedAt?.slice(0, 10)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      )}

      {shots.length > 0 && (
        <section className="flex flex-col gap-6">
          <SectionLabel href="/pictures">Seeing</SectionLabel>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shots.map((post) =>
              post.picture ? (
                <li key={post.id}>
                  <Link href="/pictures" className="group block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- media URLs are arbitrary until uploads land */}
                    <img
                      src={post.picture.media.url}
                      alt={post.picture.media.alt}
                      width={post.picture.media.width}
                      height={post.picture.media.height}
                      className="aspect-square w-full rounded object-cover opacity-90 transition group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ) : null,
            )}
          </ul>
        </section>
      )}
    </>
  );
}

function SectionLabel({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between border-b border-neutral-200 pb-2 dark:border-neutral-800">
      <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500">{children}</h2>
      <Link href={href} className="text-xs text-neutral-500 hover:underline">
        All →
      </Link>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-20">
      {[0, 1, 2].map((group) => (
        <div key={group} className="flex flex-col gap-6">
          <div className="h-4 w-24 rounded bg-neutral-100 dark:bg-neutral-900" />
          <div className="h-40 w-full rounded bg-neutral-100 dark:bg-neutral-900" />
        </div>
      ))}
    </div>
  );
}
