"use client";

import { useState } from "react";
import {
  AdminGhostButton,
  AdminListButton,
  AdminLoading,
  AdminPageHeader,
  AdminPanel,
  Field,
  LoadError,
  SaveBar,
  inputClass,
  textareaClass,
  useCmsCollection,
  type Tagged,
} from "@/components/admin/CmsHooks";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { FaqField, ListField, PairsField, Rows } from "@/components/admin/ListFields";
import { keyOf, type Item } from "@/lib/cms/patch";

export type FieldDef = {
  key: string;
  label: string;
  type?:
    | "text" | "textarea" | "long" | "select" | "checkbox" | "checks"
    | "date" | "slug" | "list" | "pairs" | "faqs" | "image" | "images";
  options?: string[];
  ratio?: [number, number];
  size?: { width: number; height: number };
  contain?: boolean;
  hint?: string;
};

export type EditorConfig = {
  collection: string;
  eyebrow: string;
  title: string;
  description: string;
  noun: string;
  /** Which field names an item in the list. */
  nameKey: string;
  fields: FieldDef[];
  blank: () => Item;
  reorder?: boolean;
  preview?: boolean;
};

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function CollectionEditor({
  config,
  toolbar,
}: {
  config: EditorConfig;
  toolbar?: React.ReactNode;
}) {
  const { collection, fields, nameKey } = config;
  const cms = useCmsCollection<Tagged[]>(collection);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [uploads, setUploads] = useState(0);
  const onBusy = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1));

  if (cms.loading) return <AdminLoading />;
  const { data, base } = cms;
  if (!data || !base) return <LoadError message={cms.error} retry={cms.reload} />;

  const imageKey = fields.find((f) => f.type === "image")?.key;
  const draftable = fields.some((f) => f.key === "published");
  const nameOf = (item: Item) => String(item[nameKey] || "Untitled").slice(0, 70);
  const visible = data.filter((item) => {
    if (!JSON.stringify(item).toLowerCase().includes(query.toLowerCase())) return false;
    if (filter === "drafts") return item.published === false;
    if (filter === "published") return item.published === true;
    if (filter === "nophoto") return imageKey && !item[imageKey];
    return true;
  });
  const item = data.find((x) => x.__uid === selected) ?? visible[0];
  const index = item ? data.indexOf(item) : -1;
  const saved = item ? base.find((x) => x.__uid === item.__uid) : undefined;

  const update = (patch: Item) => {
    if (!item) return;
    setSelected(item.__uid);
    const next: Tagged = { ...item, ...patch };
    // A new item's web address follows its title until someone types their own.
    if ("title" in patch && "slug" in item && !saved) {
      const auto = slugify(String(item.title));
      if (item.slug === auto || String(item.slug).startsWith(`${config.noun}-`)) {
        next.slug = slugify(String(patch.title)) || item.slug;
      }
    }
    cms.setData(data.map((x) => (x.__uid === item.__uid ? next : x)));
  };

  const append = (value: Item) => {
    const uid = crypto.randomUUID();
    cms.setData([...data, { ...value, __uid: uid }]);
    setSelected(uid);
    setQuery("");
    setFilter("all");
  };

  const duplicate = () => {
    if (!item) return;
    const copy: Item = { ...item, [nameKey]: `${item[nameKey]} (copy)` };
    if ("id" in copy) copy.id = crypto.randomUUID();
    if ("slug" in copy) copy.slug = `${copy.slug}-copy-${crypto.randomUUID().slice(0, 4)}`;
    if ("published" in copy) copy.published = false;
    append(copy);
  };

  const move = (by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= data.length) return;
    const next = [...data];
    [next[index], next[to]] = [next[to], next[index]];
    cms.setData(next);
    setSelected(item!.__uid);
  };

  const remove = () => {
    if (!item || !confirm(`Remove “${nameOf(item)}”? It is deleted when you save.`)) return;
    cms.setData(data.filter((x) => x.__uid !== item.__uid));
    setSelected(null);
  };

  const save = async () => {
    const key = item ? keyOf(collection, item) : "";
    const fresh = await cms.save();
    if (fresh) setSelected(fresh.find((x) => keyOf(collection, x) === key)?.__uid ?? null);
  };

  const control = (field: FieldDef, target: Tagged) => {
    const { key, label, type = "text" } = field;
    const value = target[key];
    const set = (v: unknown) => update({ [key]: v });
    const text = String(value ?? "");

    if (type === "checkbox") {
      return (
        <label key={key} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} />
          {label}
        </label>
      );
    }
    if (type === "list") {
      return <ListField key={key} label={label} value={(value as string[]) ?? []} onChange={set} />;
    }
    if (type === "pairs") {
      return <PairsField key={key} label={label} value={(value as never) ?? []} onChange={set} />;
    }
    if (type === "faqs") {
      return <FaqField key={key} label={label} value={(value as never) ?? []} onChange={set} />;
    }
    if (type === "image") {
      return (
        <ImageUploadField
          key={key}
          label={label}
          value={text}
          onChange={set}
          ratio={field.ratio!}
          recommended={field.size!}
          contain={field.contain}
          onBusy={onBusy}
          previewWidth="420px"
          folder={`unknown/${collection}`}
        />
      );
    }
    if (type === "images") {
      return (
        <Rows
          key={key}
          label={label}
          items={(value as string[]) ?? []}
          blank=""
          onChange={set}
          render={(url, setUrl) => (
            <ImageUploadField
              label="Photo"
              value={url}
              onChange={setUrl}
              ratio={field.ratio!}
              recommended={field.size!}
              previewWidth="280px"
              onBusy={onBusy}
              folder={`unknown/${collection}`}
            />
          )}
        />
      );
    }
    if (type === "checks") {
      const chosen = (value as string[]) ?? [];
      return (
        <fieldset key={key} className="space-y-2">
          <legend className="text-[11px] uppercase tracking-[0.18em] text-charcoal/45">{label}</legend>
          <div className="flex flex-wrap gap-3">
            {field.options!.map((option) => (
              <label key={option} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={chosen.includes(option)}
                  onChange={(e) =>
                    set(e.target.checked ? [...chosen, option] : chosen.filter((x) => x !== option))
                  }
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      );
    }
    return (
      <div key={key} className="space-y-1">
        <Field label={label}>
          {type === "textarea" || type === "long" ? (
            <textarea
              className={`${textareaClass} ${type === "long" ? "min-h-[220px]" : ""}`}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
          ) : type === "select" ? (
            <select className={inputClass} value={text} onChange={(e) => set(e.target.value)}>
              {field.options!.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <input
              type={type === "date" ? "date" : "text"}
              className={inputClass}
              value={text}
              onChange={(e) =>
                set(
                  type === "slug"
                    ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")
                    : e.target.value
                )
              }
            />
          )}
        </Field>
        {type === "slug" && saved && saved[key] !== value && (
          <p className="text-xs text-amber-700">
            Changing the web address breaks links people already have.
          </p>
        )}
        {field.hint && <p className="text-xs text-charcoal/45">{field.hint}</p>}
      </div>
    );
  };

  return (
    <fieldset disabled={uploads > 0} className="min-w-0">
      <SaveBar
        saving={cms.saving}
        savedAt={cms.savedAt}
        error={cms.error}
        dirty={cms.dirty}
        onSave={save}
        onDiscard={cms.discard}
        extra={
          <>
            {toolbar}
            <AdminGhostButton onClick={() => append(config.blank())}>
              + Add {config.noun}
            </AdminGhostButton>
          </>
        }
      />
      <AdminPageHeader eyebrow={config.eyebrow} title={config.title} description={config.description} />

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <aside className="w-full shrink-0 space-y-2 lg:w-64">
          <input
            type="search"
            className={inputClass}
            placeholder={`Search ${data.length}…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {(draftable || imageKey) && (
            <select className={inputClass} value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Show all</option>
              {draftable && <option value="drafts">Drafts</option>}
              {draftable && <option value="published">Published</option>}
              {imageKey && <option value="nophoto">Missing photo</option>}
            </select>
          )}
          <div className="max-h-[60vh] space-y-1 overflow-y-auto">
            {visible.map((x) => (
              <AdminListButton
                key={x.__uid}
                active={x.__uid === item?.__uid}
                onClick={() => setSelected(x.__uid)}
              >
                {x.published === false ? "Draft · " : ""}
                {x.featured ? "★ " : ""}
                {nameOf(x)}
              </AdminListButton>
            ))}
            {!visible.length && <p className="p-2 text-sm text-charcoal/45">Nothing here.</p>}
          </div>
        </aside>

        {item && (
          <AdminPanel className="min-w-0 flex-1">
            <fieldset key={item.__uid} disabled={cms.saving} className="min-w-0 space-y-5">
              <div className="flex flex-wrap gap-2">
                {config.reorder && (
                  <>
                    <AdminGhostButton onClick={() => move(-1)}>↑ Move up</AdminGhostButton>
                    <AdminGhostButton onClick={() => move(1)}>↓ Move down</AdminGhostButton>
                  </>
                )}
                <AdminGhostButton onClick={duplicate}>Duplicate</AdminGhostButton>
                <AdminGhostButton danger onClick={remove}>Remove</AdminGhostButton>
                {config.preview &&
                  (saved && !cms.dirty ? (
                    <a
                      className="border border-charcoal/15 px-3 py-1.5 text-xs hover:border-charcoal"
                      href={`/api/admin/preview?type=${collection}&slug=${encodeURIComponent(String(item.slug))}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Preview ↗
                    </a>
                  ) : (
                    <span className="self-center text-xs text-charcoal/45">Save to preview</span>
                  ))}
              </div>
              {fields.map((field) => control(field, item))}
            </fieldset>
          </AdminPanel>
        )}
      </div>
    </fieldset>
  );
}
