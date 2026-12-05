"use server";

import { redirect } from "next/navigation";
import { createSession, safeEqual } from "@/lib/auth/session";

export async function signIn(_previous: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD;

  if (!expected) return "ADMIN_PASSWORD is not set in .env.local.";
  if (!safeEqual(password, expected)) return "Wrong password.";

  await createSession();
  redirect("/admin");
}
