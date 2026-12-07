import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { createSession, safeEqual } from "../../lib/auth/session";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const password = String(formData.get("password") ?? "");
  const expected = env.ADMIN_PASSWORD;

  if (!expected) return new Response("ADMIN_PASSWORD is not set.", { status: 500 });
  if (!safeEqual(password, expected)) return redirect("/login?error=1");

  await createSession(cookies);
  return redirect("/admin");
};
