import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

function create(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set — copy .env.example to .env and fill it in.");
  }
  return drizzle(neon(url), { schema });
}

let client: Db | undefined;

/** Lazily creates the Neon HTTP client so importing this module never throws at build time. */
export function getDb(): Db {
  client ??= create();
  return client;
}
