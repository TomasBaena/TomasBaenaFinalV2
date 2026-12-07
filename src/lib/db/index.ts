import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import * as schema from "./schema";

export type Db = DrizzleD1Database<typeof schema>;

function create(): Db {
  return drizzle(env.DB, { schema });
}

let client: Db | undefined;

/** Lazily creates the D1 client so importing this module never throws at build time. */
export function getDb(): Db {
  client ??= create();
  return client;
}
