/**
 * Saves send only what a person changed, so two people editing different items
 * never overwrite each other. Shared by the browser and the server.
 */
export type Item = Record<string, unknown>;

export type Change = {
  /** Identifies the item as it was loaded (slug or id). Empty for site/home fields. */
  key: string;
  /** The value the editor started from. null means the item is new. */
  base: unknown;
  /** The new value. null means the item was removed. */
  next: unknown;
};

export type Patch = { changes: Change[]; order?: string[] };

export const SLUG_COLLECTIONS = ["services", "projects", "industries", "articles"];

export function keyOf(collection: string, item: Item): string {
  return String(SLUG_COLLECTIONS.includes(collection) ? item.slug : item.id);
}

/** Order-independent comparison text. */
export function stable(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v
  );
}
