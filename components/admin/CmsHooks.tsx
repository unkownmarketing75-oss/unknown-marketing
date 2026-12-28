"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { keyOf, stable, type Item, type Patch } from "@/lib/cms/patch";

/* ---------- unsaved changes ---------- */

const unsaved = new Set<string>();

/** Ask before throwing away edits. True means it is fine to leave. */
export function confirmLeave(): boolean {
  return !unsaved.size || window.confirm("You have unsaved changes. Leave and lose them?");
}

export function useUnsavedGuard(dirty: boolean) {
  const id = useId();
  useEffect(() => {
    if (!dirty) return;
    unsaved.add(id);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved.delete(id);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, id]);
}

/* ---------- loading and saving content ---------- */

/** A list item tagged so it can be followed even if its web address is edited. */
export type Tagged = Item & { __uid: string };

const strip = (item: Item) => {
  const rest: Item = { ...item };
  delete rest.__uid;
  return rest;
};

const tag = (value: unknown) =>
  Array.isArray(value)
    ? value.map((item) => ({ ...(item as Item), __uid: crypto.randomUUID() }))
    : value;

function diff(collection: string, base: unknown, data: unknown): Patch {
  if (!Array.isArray(data)) {
    const before = base as Item;
    const after = data as Item;
    return {
      changes: Object.keys(after)
        .filter((key) => stable(before[key]) !== stable(after[key]))
        .map((key) => ({ key, base: before[key], next: after[key] })),
    };
  }
  const before = base as Tagged[];
  const after = data as Tagged[];
  const original = new Map(before.map((item) => [item.__uid, item]));
  const present = new Set(after.map((item) => item.__uid));
  const changes: Patch["changes"] = [];
  for (const item of after) {
    const old = original.get(item.__uid);
    if (!old) {
      changes.push({ key: keyOf(collection, item), base: null, next: strip(item) });
    } else if (stable(strip(old)) !== stable(strip(item))) {
      changes.push({ key: keyOf(collection, old), base: strip(old), next: strip(item) });
    }
  }
  for (const old of before) {
    if (!present.has(old.__uid)) {
      changes.push({ key: keyOf(collection, old), base: strip(old), next: null });
    }
  }
  // Without an order request the server keeps existing items in place and appends new ones.
  const expected = [
    ...before.filter((item) => present.has(item.__uid)),
    ...after.filter((item) => !original.has(item.__uid)),
  ];
  return expected.map((item) => item.__uid).join() === after.map((item) => item.__uid).join()
    ? { changes }
    : { changes, order: after.map((item) => keyOf(collection, item)) };
}

export function useCmsCollection<T>(collection: string) {
  const [state, setState] = useState<{ base: unknown; data: unknown } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const accept = (value: unknown) => {
    const tagged = tag(value);
    setState({ base: tagged, data: tagged });
    return tagged;
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/content/${collection}`);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Failed to load");
      accept(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [collection]);

  useEffect(() => {
    load();
  }, [load]);

  const patch = useMemo(
    () => (state ? diff(collection, state.base, state.data) : null),
    [collection, state]
  );
  const dirty = Boolean(patch && (patch.changes.length || patch.order));
  useUnsavedGuard(dirty);

  const setData = (next: T) => setState((s) => s && { ...s, data: next });

  /** Returns the freshly saved value, or null if it failed (edits are kept). */
  const save = async (): Promise<T | null> => {
    if (!patch || !dirty) return null;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/content/${collection}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? "Your session ended. Sign in from a new tab, then press Save again."
            : body?.error || "Failed to save"
        );
      }
      setSavedAt(new Date().toLocaleTimeString());
      return accept(body) as T;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    if (!dirty || window.confirm("Discard your unsaved changes and reload?")) load();
  };

  return {
    data: (state?.data ?? null) as T | null,
    base: (state?.base ?? null) as T | null,
    setData,
    loading,
    saving,
    error,
    savedAt,
    dirty,
    save,
    reload: load,
    discard,
  };
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="space-y-3">
      <p className="text-red-700">{message || "Could not load."}</p>
      <AdminGhostButton onClick={retry}>Try again</AdminGhostButton>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-[11px] tracking-[0.18em] uppercase text-charcoal/45">
        {label}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "admin-input w-full border border-charcoal/10 bg-white/80 px-3.5 py-3 text-sm outline-none transition focus:border-nude focus:bg-white focus:shadow-[0_0_0_3px_rgba(191,153,144,0.18)]";

export const textareaClass = `${inputClass} min-h-[110px] resize-y`;

export function AdminPageHeader({
  eyebrow = "CMS",
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="relative mb-8 overflow-hidden border border-charcoal/10 bg-white/50 p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-nude/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-32 rounded-full bg-blush/40 blur-3xl" />
      <p className="eyebrow relative mb-3 text-nude">{eyebrow}</p>
      <h1 className="relative font-display text-3xl leading-display sm:text-4xl md:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/55 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export function AdminPanel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border border-charcoal/10 bg-white/60 p-5 shadow-[0_20px_60px_rgba(33,33,33,0.04)] backdrop-blur-sm sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function SaveBar({
  saving,
  savedAt,
  error,
  onSave,
  dirty,
  onDiscard,
  extra,
}: {
  saving: boolean;
  savedAt: string | null;
  error: string;
  onSave: () => void;
  dirty: boolean;
  onDiscard: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="sticky top-28 z-20 md:top-0 -mx-4 mb-8 flex flex-wrap items-center gap-3 border-b border-charcoal/10 bg-sand/80 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 md:-mx-10 md:px-10">
      <motion.button
        type="button"
        onClick={onSave}
        disabled={saving || !dirty}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        className="relative overflow-hidden bg-charcoal px-5 py-2.5 text-[11px] tracking-[0.2em] uppercase text-sand disabled:opacity-50"
      >
        <span
          className={`absolute inset-0 bg-nude/30 ${saving ? "admin-save-pulse" : ""}`}
        />
        <span className="relative z-10">
          {saving ? "Saving…" : "Save changes"}
        </span>
      </motion.button>
      {dirty && !saving && (
        <>
          <span className="text-xs text-amber-700">Unsaved changes</span>
          <button type="button" onClick={onDiscard} className="text-xs underline">
            Discard
          </button>
        </>
      )}
      {savedAt && !dirty && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-xs text-charcoal/45"
        >
          Saved {savedAt}
        </motion.span>
      )}
      {error && <span className="text-xs text-red-700">{error}</span>}
      <div className="ml-auto flex flex-wrap items-center gap-2">{extra}</div>
    </div>
  );
}

export function AdminListButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative block w-full truncate px-3 py-2.5 text-left text-sm transition ${
        active
          ? "bg-charcoal text-sand"
          : "bg-white/70 text-charcoal/70 hover:bg-white hover:text-charcoal"
      }`}
    >
      {active && (
        <span className="absolute inset-y-0 left-0 w-[3px] bg-nude" />
      )}
      {children}
    </button>
  );
}

export function AdminGhostButton({
  onClick,
  children,
  danger,
}: {
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border px-3 py-1.5 text-xs transition ${
        danger
          ? "border-red-300 text-red-700 hover:bg-red-50"
          : "border-charcoal/15 hover:border-charcoal hover:bg-white"
      }`}
    >
      {children}
    </button>
  );
}

export function AdminLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-charcoal/45">
      <motion.div
        className="h-10 w-10 border border-charcoal/15 border-t-nude"
        animate={{ rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
      />
      <p className="text-sm tracking-wide">{label}</p>
    </div>
  );
}
