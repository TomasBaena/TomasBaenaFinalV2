import Link from "next/link";
import type { ReactNode } from "react";
import { requireOwner } from "@/lib/auth/session";
import { signOut } from "./actions";

/** Admin is server-rendered per request; a static shell would only hide the guard. */
export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireOwner();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-10">
      <nav className="flex items-center gap-6 border-b border-neutral-200 pb-4 text-sm dark:border-neutral-800">
        <Link href="/admin" className="font-medium">
          Admin
        </Link>
        <Link href="/admin/projects" className="text-neutral-600 hover:underline dark:text-neutral-400">
          Projects
        </Link>
        <Link href="/admin/notes" className="text-neutral-600 hover:underline dark:text-neutral-400">
          Notes
        </Link>
        <Link href="/admin/pictures" className="text-neutral-600 hover:underline dark:text-neutral-400">
          Pictures
        </Link>
        <Link href="/admin/media" className="text-neutral-600 hover:underline dark:text-neutral-400">
          Media
        </Link>
        <Link href="/" className="ml-auto text-neutral-600 hover:underline dark:text-neutral-400">
          View site
        </Link>
        <form action={signOut}>
          <button type="submit" className="text-neutral-600 hover:underline dark:text-neutral-400">
            Sign out
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
