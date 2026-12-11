import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getDb } from "../../lib/db";
import { messages } from "../../lib/db/schema";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OWNER_EMAIL = "tomasbaena@live.com";
const FROM_EMAIL = "noreply@tomasbaena.com";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const POST: APIRoute = async ({ request }) => {
  const formData = await request.formData();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const body = String(formData.get("message") ?? "").trim();
  const honeypot = String(formData.get("website") ?? "");

  // Honeypot: humans never fill the hidden field; bots do. Pretend success.
  if (honeypot) return new Response(JSON.stringify({ ok: true }), { status: 200 });

  if (!name || !email || !body) {
    return new Response(JSON.stringify({ error: "Name, email, and message are required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (name.length > 120 || email.length > 254) {
    return new Response(JSON.stringify({ error: "Name or email is too long." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (!EMAIL_RE.test(email)) {
    return new Response(JSON.stringify({ error: "Enter a valid email address." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (body.length > 4000) {
    return new Response(JSON.stringify({ error: "Message is too long." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const db = getDb();
  await db.insert(messages).values({ name, email, body });

  // Notify the owner by email. Best-effort: the message is already persisted,
  // so an email failure should not fail the submission.
  try {
    await env.EMAIL.send({
      to: OWNER_EMAIL,
      from: FROM_EMAIL,
      replyTo: email,
      subject: `New contact message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${body}`,
      html:
        `<p><strong>Name:</strong> ${escapeHtml(name)}</p>` +
        `<p><strong>Email:</strong> ${escapeHtml(email)}</p>` +
        `<p>${escapeHtml(body).replace(/\n/g, "<br>")}</p>`,
    });
  } catch (error) {
    console.error("Failed to send contact email", error);
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
