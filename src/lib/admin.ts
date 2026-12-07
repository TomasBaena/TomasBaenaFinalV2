export function toSlug(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function list(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function dateOnly(value: FormDataEntryValue | null): string | null {
  const raw = String(value ?? "").trim();
  return raw ? `${raw}T00:00:00.000Z` : null;
}
