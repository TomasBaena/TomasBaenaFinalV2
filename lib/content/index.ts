import { createFileStore } from "./file-store";
import type { ContentStore } from "./store";

let store: Promise<ContentStore> | undefined;

/**
 * Today: a JSON file under `.data/` (gitignored).
 * Later: the Drizzle store, selected by env once the schema is settled.
 */
export function getStore(): Promise<ContentStore> {
  store ??= createFileStore();
  return store;
}
