import { createDbStore } from "./db-store";
import type { ContentStore } from "./store";

let store: Promise<ContentStore> | undefined;

/** D1-backed store. Seeded with placeholder content on first use. */
export function getStore(): Promise<ContentStore> {
  store ??= createDbStore();
  return store;
}
