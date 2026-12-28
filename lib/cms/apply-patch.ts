import { keyOf, stable, SLUG_COLLECTIONS, type Item, type Patch } from "@/lib/cms/patch";
import { UserError } from "@/lib/admin/errors";

const same = (a: unknown, b: unknown) => stable(a) === stable(b);

const conflict = (what: string) =>
  new UserError(
    `Someone else changed ${what} while you were editing. Copy anything you need, then reload.`,
    409
  );

const LIST_FIELDS = ["services", "offerings", "process", "capabilities", "gallery", "keywords"];

/** Drop the empty rows that are allowed while typing. */
function clean(item: Item): Item {
  const out: Item = { ...item };
  for (const field of LIST_FIELDS) {
    if (Array.isArray(out[field])) {
      out[field] = (out[field] as unknown[]).map((v) => String(v).trim()).filter(Boolean);
    }
  }
  if (Array.isArray(out.results)) {
    out.results = (out.results as { label: string; value: string }[]).filter(
      (r) => r.label.trim() || r.value.trim()
    );
  }
  if (Array.isArray(out.faqs)) {
    out.faqs = (out.faqs as { q: string; a: string }[]).filter((f) => f.q.trim() || f.a.trim());
  }
  return out;
}

const REQUIRED: Record<string, string> = {
  services: "title",
  projects: "title",
  industries: "title",
  articles: "title",
  team: "name",
  clients: "name",
  testimonials: "quote",
  stats: "label",
  jobs: "title",
};

function validate(collection: string, item: Item) {
  const field = REQUIRED[collection];
  if (field && !String(item[field] ?? "").trim()) {
    throw new UserError(`Every item needs a ${field}.`);
  }
  if (SLUG_COLLECTIONS.includes(collection)) {
    const slug = String(item.slug ?? "");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*-?$/.test(slug)) {
      throw new UserError(
        `"${slug}" is not a valid web address. Use lowercase letters, numbers and dashes.`
      );
    }
  }
  if (collection === "articles" && item.date && !/^\d{4}-\d{2}-\d{2}$/.test(String(item.date))) {
    throw new UserError("Article dates must look like 2026-01-31.");
  }
}

/** Fields of the homepage or site settings. */
export function applyFields(current: Item, patch: Patch): Item {
  const next: Item = { ...current };
  for (const change of patch.changes) {
    if (!(change.key in current)) throw new UserError("Unknown setting");
    if (!same(current[change.key], change.base) && !same(current[change.key], change.next)) {
      throw conflict(`"${change.key}"`);
    }
    next[change.key] = change.next;
  }
  return clean(next);
}

export function applyList(collection: string, current: Item[], patch: Patch): Item[] {
  let list = [...current];
  const touched: Item[] = [];
  /** Keys after a rename, so a requested order still finds the item. */
  const renamed = new Map<string, string>();

  for (const change of patch.changes) {
    const next = change.next ? clean(change.next as Item) : null;
    const index = list.findIndex((item) => keyOf(collection, item) === change.key);
    const found = index < 0 ? null : list[index];
    const label = String(
      found?.title ?? found?.name ?? (change.base as Item | null)?.title ?? "an item"
    );

    if (change.base === null) {
      if (!next) continue;
      if (found) {
        if (same(found, next)) continue;
        throw new UserError(`The web address "${change.key}" is already used.`, 409);
      }
      list.push(next);
      touched.push(next);
      continue;
    }

    if (!found) {
      if (!next) continue; // already removed
      throw conflict(`"${label}"`);
    }
    if (!same(found, change.base) && !(next && same(found, next))) {
      throw conflict(`"${label}"`);
    }
    if (next) {
      list[index] = next;
      touched.push(next);
      renamed.set(change.key, keyOf(collection, next));
    } else {
      list.splice(index, 1);
    }
  }

  for (const item of touched) {
    validate(collection, item);
    const key = keyOf(collection, item);
    if (list.filter((other) => keyOf(collection, other) === key).length > 1) {
      throw new UserError(`The web address "${key}" is already used.`, 409);
    }
  }

  if (patch.order) {
    const position = new Map(patch.order.map((key, i) => [renamed.get(key) ?? key, i]));
    // Items someone else added are not in the requested order; they stay at the end.
    const rank = (item: Item) => position.get(keyOf(collection, item)) ?? position.size;
    list = list.sort((a, b) => rank(a) - rank(b));
    if (collection === "team" || collection === "stats") {
      list = list.map((item, i) => ({ ...item, order: i + 1 }));
    }
  }
  return list;
}
