import type { APIRoute } from "astro";
import { getStore } from "../../../../lib/content";
import { isOwner } from "../../../../lib/auth/session";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!(await isOwner(cookies))) return redirect("/login");

  const formData = await request.formData();
  const id = String(formData.get("id") ?? "");
  if (id) await (await getStore()).deletePost(id);

  return redirect("/admin/projects");
};
