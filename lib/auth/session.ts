import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "portfolio_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  sub: "owner";
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set. Add it to .env.local.");
  return value;
}

/** Constant-time comparison for equal-length strings (length itself is not secret enough to matter here). */
export function safeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function sign(payload: string): Promise<string> {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

export async function createSession(): Promise<void> {
  const payload: SessionPayload = { sub: "owner", exp: Date.now() + MAX_AGE_SECONDS * 1000 };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const token = `${encoded}.${await sign(encoded)}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

async function readSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  if (!safeEqual(signature, await sign(encoded))) return null;

  try {
    const payload = JSON.parse(decoder.decode(fromBase64Url(encoded))) as SessionPayload;
    if (payload.sub !== "owner" || payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function isOwner(): Promise<boolean> {
  return (await readSession()) !== null;
}

/** Server-side gate. Call in every admin layout, page, and mutation — hiding UI is not access control. */
export async function requireOwner(): Promise<void> {
  if (!(await isOwner())) redirect("/login");
}
